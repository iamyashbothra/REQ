import bcrypt from 'bcryptjs'
import { Router, type NextFunction, type Request, type Response } from 'express'
import { env } from './env.js'
import { HttpError } from './httpError.js'
import { verifyFirebaseIdToken } from './firebaseVerify.js'
import { sendExistingAccountEmail, sendVerificationEmail } from './mail.js'
import { User } from './models.js'
import { PENDING_TTL_SEC, setPreCsrfCookie } from './cookies.js'
import * as store from './redis.js'
import {
  assertPreCsrf,
  clientIp,
  credentialsSchema,
  googleAuthSchema,
  issuePreCsrf,
  limit,
  parseBody,
  requireBrowserOrigin,
} from './security.js'
import {
  createSession,
  destroySession,
  readSession,
  rotateRefresh,
  type AuthContext,
} from './session.js'
import { randomToken, tokenHash } from './tokens.js'

const router = Router()
router.use(requireBrowserOrigin)

let dummyHash = ''

export async function initAuth(): Promise<void> {
  dummyHash = await bcrypt.hash('not-a-real-password', 12)
}

function asyncRoute(handler: (req: Request, res: Response) => Promise<void>) {
  return (req: Request, res: Response, next: NextFunction) => {
    handler(req, res).catch(next)
  }
}

function sessionUser(res: Response): AuthContext {
  const auth = res.locals.auth as AuthContext | undefined
  if (!auth?.userId) throw new HttpError(401, 'Sign in to continue.')
  return auth
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const changing = !['GET', 'HEAD', 'OPTIONS'].includes(req.method.toUpperCase())
  readSession(req, changing)
    .then((auth) => {
      if (!auth) {
        next(new HttpError(401, 'Sign in to continue.'))
        return
      }
      res.locals.auth = auth
      next()
    })
    .catch(next)
}

function rejectForeignAccount(req: Request, userId: string): void {
  const queryId = req.query.userId
  const bodyId =
    req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? (req.body as { userId?: unknown }).userId
      : undefined
  const claimed = typeof queryId === 'string' ? queryId : bodyId
  if (typeof claimed === 'string' && claimed !== userId) {
    throw new HttpError(403, 'You cannot access another account.')
  }
}

async function publicUser(userId: string): Promise<{ id: string; email: string } | null> {
  const user = await User.findById(userId).select('email').lean()
  if (!user || typeof user.email !== 'string') return null
  return { id: userId, email: user.email }
}

function pendingName(email: string): string {
  return `pending:${tokenHash(email)}`
}

function redirectAuth(res: Response, hash: 'verified' | 'verify-error'): void {
  const url = new URL(env.clientUrl)
  url.hash = `/${hash}`
  res.set('Cache-Control', 'no-store')
  res.redirect(303, url.toString())
}

const signupMessage =
  'Check your email for a verification link. Your account is saved only after you open that link.'

router.get('/csrf', asyncRoute(async (_req, res) => {
  const token = randomToken()
  await issuePreCsrf(token)
  setPreCsrfCookie(res, token)
  res.json({ csrfToken: token })
}))

router.post('/signup', asyncRoute(async (req, res) => {
  await assertPreCsrf(req)
  const { email, password } = parseBody(credentialsSchema, req.body)
  const ip = clientIp(req)
  await limit(`signup:ip:${ip}`, 10, 15 * 60)
  await limit(`signup:email:${tokenHash(email)}`, 5, 60 * 60)

  const passwordHash = await bcrypt.hash(password, 12)
  const existing = await User.findOne({ email }).select('_id').lean()
  if (existing) {
    try {
      if (env.resend || env.smtp) await sendExistingAccountEmail(email)
      else if (env.isProduction) {
        throw new HttpError(503, 'Email is not configured yet. Add an email provider configuration.')
      }
    } catch (error) {
      if (error instanceof HttpError) throw error
      console.error('Mail send failed', error instanceof Error ? error.message.slice(0, 200) : 'Unknown error')
      throw new HttpError(503, 'Could not send email. Try again in a moment.')
    }
    res.json({ ok: true, message: signupMessage })
    return
  }

  const token = randomToken()
  const verifyHash = tokenHash(token)
  const pendingKey = pendingName(email)
  const previous = await store.get(pendingKey)
  if (previous) {
    try {
      const parsed = JSON.parse(previous) as { verifyHash?: string }
      if (parsed.verifyHash && /^[a-f0-9]{64}$/.test(parsed.verifyHash)) {
        await store.del(`verify:${parsed.verifyHash}`)
      }
    } catch {
      // The old pending record is replaced below.
    }
  }
  await store.setExMany([
    {
      name: pendingKey,
      value: JSON.stringify({ email, passwordHash, verifyHash }),
      seconds: PENDING_TTL_SEC,
    },
    { name: `verify:${verifyHash}`, value: pendingKey, seconds: PENDING_TTL_SEC },
  ])

  const link = `${env.appUrl}/api/auth/verify?token=${encodeURIComponent(token)}`
  try {
    if (!env.resend && !env.smtp) {
      if (env.isProduction) {
        throw new HttpError(503, 'Email is not configured yet. Add an email provider configuration.')
      }
      console.info('SMTP is not configured. Verification link issued for local signup.')
      res.json({ ok: true, message: signupMessage, devVerificationUrl: link })
      return
    }
    await sendVerificationEmail(email, link)
  } catch (error) {
    await store.del(pendingKey, `verify:${verifyHash}`)
    if (error instanceof HttpError) throw error
    console.error('Mail send failed', error instanceof Error ? error.message.slice(0, 200) : 'Unknown error')
    throw new HttpError(503, 'Could not send the verification email. Try again in a moment.')
  }

  res.json({ ok: true, message: signupMessage })
}))

router.get('/verify', asyncRoute(async (req, res) => {
  await limit(`verify:ip:${clientIp(req)}`, 30, 60 * 60)
  const token = req.query.token
  if (typeof token !== 'string' || !/^[A-Za-z0-9_-]{20,200}$/.test(token)) {
    redirectAuth(res, 'verify-error')
    return
  }

  const pendingKey = await store.getdel(`verify:${tokenHash(token)}`)
  if (!pendingKey || !/^pending:[a-f0-9]{64}$/.test(pendingKey)) {
    redirectAuth(res, 'verify-error')
    return
  }
  const raw = await store.getdel(pendingKey)
  if (!raw) {
    redirectAuth(res, 'verify-error')
    return
  }

  let pending: { email?: string; passwordHash?: string }
  try {
    pending = JSON.parse(raw) as { email?: string; passwordHash?: string }
  } catch {
    redirectAuth(res, 'verify-error')
    return
  }
  if (
    !pending.email ||
    !pending.passwordHash ||
    !/^\$2[aby]\$/.test(pending.passwordHash)
  ) {
    redirectAuth(res, 'verify-error')
    return
  }

  try {
    await User.create({
      email: pending.email,
      passwordHash: pending.passwordHash,
      verifiedAt: new Date(),
    })
  } catch (error) {
    const duplicate = typeof error === 'object' && error !== null && 'code' in error && (error as { code: number }).code === 11000
    if (!duplicate) throw error
  }

  redirectAuth(res, 'verified')
}))

router.post('/signin', asyncRoute(async (req, res) => {
  await assertPreCsrf(req)
  const { email, password } = parseBody(credentialsSchema, req.body)
  const ip = clientIp(req)
  await limit(`signin:ip:${ip}`, 30, 15 * 60)
  const failKey = `fail:${tokenHash(email)}`
  if (await store.slotCount(failKey) >= 8) {
    throw new HttpError(429, 'Too many attempts. Wait a few minutes and try again.', 15 * 60)
  }

  const user = await User.findOne({ email }).select('email passwordHash')
  const hash = user && typeof user.passwordHash === 'string' && /^\$2[aby]\$/.test(user.passwordHash)
    ? user.passwordHash
    : dummyHash
  let matches = false
  try {
    matches = await bcrypt.compare(password, hash)
  } catch {
    matches = false
  }

  if (!user) {
    const waiting = await store.exists(pendingName(email))
    if (waiting) {
      throw new HttpError(403, 'Verify your email before signing in. Open the link we sent you.')
    }
    await store.takeSlot(failKey, 8, 15 * 60)
    throw new HttpError(401, 'Invalid email or password.')
  }
  if (!matches) {
    await store.takeSlot(failKey, 8, 15 * 60)
    throw new HttpError(401, 'Invalid email or password.')
  }

  await store.clearSlot(failKey)
  const auth = await createSession(res, user.id)
  clearPreCsrf(res)
  res.json({ user: { id: user.id, email: user.email }, csrfToken: auth.csrfToken })
}))

router.post('/google', asyncRoute(async (req, res) => {
  await assertPreCsrf(req)
  const { idToken } = parseBody(googleAuthSchema, req.body)
  const ip = clientIp(req)
  await limit(`google:ip:${ip}`, 30, 15 * 60)

  const verified = await verifyFirebaseIdToken(idToken, env.firebaseProjectId)

  let user = await User.findOne({ email: verified.email }).select('email firebaseUid displayName photoUrl')
  if (!user) {
    try {
      user = await User.create({
        email: verified.email,
        passwordHash: '',
        authProvider: 'google',
        firebaseUid: verified.uid,
        displayName: verified.name,
        photoUrl: verified.picture,
        verifiedAt: new Date(),
      })
    } catch (error) {
      const duplicate =
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        (error as { code: number }).code === 11000
      if (!duplicate) throw error
      user = await User.findOne({ email: verified.email }).select('email firebaseUid displayName photoUrl')
    }
  } else if (!user.firebaseUid) {
    user.firebaseUid = verified.uid
    if (!user.displayName && verified.name) user.displayName = verified.name
    if (!user.photoUrl && verified.picture) user.photoUrl = verified.picture
    await user.save()
  }

  if (!user) {
    throw new HttpError(500, 'Could not sign in with Google right now.')
  }

  const auth = await createSession(res, user.id)
  clearPreCsrf(res)
  res.json({ user: { id: user.id, email: user.email }, csrfToken: auth.csrfToken })
}))

router.post('/refresh', asyncRoute(async (req, res) => {
  const auth = await rotateRefresh(req, res)
  if (!auth) throw new HttpError(401, 'Sign in to continue.')
  const user = await publicUser(auth.userId)
  if (!user) {
    await destroySession(auth, res)
    throw new HttpError(401, 'Sign in to continue.')
  }
  res.json({ user, csrfToken: auth.csrfToken })
}))

router.get('/session', asyncRoute(async (req, res) => {
  let auth = await readSession(req, false)
  if (!auth) auth = await rotateRefresh(req, res)
  if (!auth) throw new HttpError(401, 'Sign in to continue.')
  const user = await publicUser(auth.userId)
  if (!user) {
    await destroySession(auth, res)
    throw new HttpError(401, 'Sign in to continue.')
  }
  res.json({ user, csrfToken: auth.csrfToken })
}))

router.post('/logout', requireAuth, asyncRoute(async (req, res) => {
  const auth = sessionUser(res)
  rejectForeignAccount(req, auth.userId)
  await destroySession(auth, res)
  res.json({ ok: true })
}))

function clearPreCsrf(res: Response): void {
  res.clearCookie('dojo_precsrf', {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: 'lax',
    path: '/api/auth',
  })
}

export function accountGuard(req: Request, res: Response): string {
  const auth = sessionUser(res)
  rejectForeignAccount(req, auth.userId)
  return auth.userId
}

export default router
