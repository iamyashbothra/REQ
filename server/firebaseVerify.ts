import crypto from 'node:crypto'
import { HttpError } from './httpError.js'

const GOOGLE_JWKS_URL =
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'

type JwkEntry = crypto.JsonWebKey & { kid?: string; alg?: string; use?: string }

let cachedKeys: Map<string, JwkEntry> = new Map()
let cacheExpiresAt = 0

function base64UrlToBuffer(input: string): Buffer {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/')
  const padLen = (4 - (padded.length % 4)) % 4
  return Buffer.from(padded + '='.repeat(padLen), 'base64')
}

function parseMaxAge(header: string | null): number {
  if (!header) return 3600
  const match = header.match(/max-age=(\d+)/i)
  const seconds = match ? Number(match[1]) : 3600
  return Number.isFinite(seconds) && seconds > 60 ? seconds : 3600
}

async function getGoogleJwks(forceRefresh = false): Promise<Map<string, JwkEntry>> {
  const now = Date.now()
  if (!forceRefresh && cachedKeys.size > 0 && now < cacheExpiresAt) {
    return cachedKeys
  }

  let response: Response
  try {
    response = await fetch(GOOGLE_JWKS_URL)
  } catch {
    throw new HttpError(503, 'Could not reach Google authentication servers. Try again.')
  }

  if (!response.ok) {
    throw new HttpError(503, 'Could not verify Google sign-in right now. Try again.')
  }

  const data = (await response.json()) as { keys?: JwkEntry[] }
  if (!Array.isArray(data.keys) || data.keys.length === 0) {
    throw new HttpError(503, 'Invalid Google signing key response.')
  }

  const next = new Map<string, JwkEntry>()
  for (const key of data.keys) {
    if (key.kid && key.kty === 'RSA') {
      next.set(key.kid, key)
    }
  }
  cachedKeys = next
  cacheExpiresAt = now + parseMaxAge(response.headers.get('cache-control')) * 1000
  return next
}

export type VerifiedFirebaseUser = {
  uid: string
  email: string
  emailVerified: boolean
  name?: string
  picture?: string
}

/**
 * Cryptographically verifies a Firebase Auth ID token (RS256) against Google's
 * official public JWKS endpoint and enforces all Firebase token claim rules.
 */
export async function verifyFirebaseIdToken(
  idToken: string,
  expectedProjectId: string,
): Promise<VerifiedFirebaseUser> {
  if (!expectedProjectId) {
    throw new HttpError(
      503,
      'Google Sign-In is not configured on the server. Add FIREBASE_PROJECT_ID to .env.',
    )
  }

  const parts = idToken.split('.')
  if (parts.length !== 3) {
    throw new HttpError(401, 'Invalid Google authentication token.')
  }
  const [headerB64, payloadB64, signatureB64] = parts

  let header: { alg?: string; kid?: string; typ?: string }
  let payload: Record<string, unknown>
  try {
    header = JSON.parse(base64UrlToBuffer(headerB64).toString('utf8')) as {
      alg?: string
      kid?: string
      typ?: string
    }
    payload = JSON.parse(base64UrlToBuffer(payloadB64).toString('utf8')) as Record<string, unknown>
  } catch {
    throw new HttpError(401, 'Malformed Google authentication token.')
  }

  if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) {
    throw new HttpError(401, 'Unsupported Google token signature.')
  }

  let keys = await getGoogleJwks(false)
  let jwk = keys.get(header.kid)
  if (!jwk) {
    keys = await getGoogleJwks(true)
    jwk = keys.get(header.kid)
  }
  if (!jwk) {
    throw new HttpError(401, 'Unknown Google signing key. Try signing in again.')
  }

  let signatureValid = false
  try {
    const publicKey = crypto.createPublicKey({ key: jwk, format: 'jwk' })
    const signedData = Buffer.from(`${headerB64}.${payloadB64}`, 'utf8')
    const signature = base64UrlToBuffer(signatureB64)
    signatureValid = crypto.verify('RSA-SHA256', signedData, publicKey, signature)
  } catch {
    signatureValid = false
  }

  if (!signatureValid) {
    throw new HttpError(401, 'Google token signature verification failed.')
  }

  const nowSec = Math.floor(Date.now() / 1000)
  const expectedIssuer = `https://securetoken.google.com/${expectedProjectId}`

  const aud = payload.aud
  const iss = payload.iss
  const exp = Number(payload.exp)
  const iat = Number(payload.iat)
  const authTime = Number(payload.auth_time)
  const sub = typeof payload.sub === 'string' ? payload.sub.trim() : ''
  const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : ''
  const emailVerified = payload.email_verified === true

  if (aud !== expectedProjectId) {
    throw new HttpError(401, 'Google token audience mismatch.')
  }
  if (iss !== expectedIssuer) {
    throw new HttpError(401, 'Google token issuer mismatch.')
  }
  if (!Number.isFinite(exp) || exp <= nowSec) {
    throw new HttpError(401, 'Google sign-in token expired. Please try again.')
  }
  if (!Number.isFinite(iat) || iat > nowSec + 60) {
    throw new HttpError(401, 'Google token issued-at time is invalid.')
  }
  if (!Number.isFinite(authTime) || authTime > nowSec + 60) {
    throw new HttpError(401, 'Google authentication time is invalid.')
  }
  if (!sub || sub.length > 128) {
    throw new HttpError(401, 'Google token subject is missing.')
  }
  if (!email || !emailVerified) {
    throw new HttpError(403, 'A verified Google email address is required to sign in.')
  }

  return {
    uid: sub,
    email,
    emailVerified,
    name: typeof payload.name === 'string' ? payload.name.slice(0, 120) : undefined,
    picture:
      typeof payload.picture === 'string' && /^https:\/\//.test(payload.picture)
        ? payload.picture.slice(0, 500)
        : undefined,
  }
}
