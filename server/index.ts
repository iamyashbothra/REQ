import cookieParser from 'cookie-parser'
import cors from 'cors'
import express, { type NextFunction, type Request, type Response } from 'express'
import helmet from 'helmet'
import mongoose from 'mongoose'
import authRoutes, { accountGuard, initAuth, requireAuth } from './authRoutes.js'
import { env } from './env.js'
import { HttpError } from './httpError.js'
import { User } from './models.js'
import presenceRoutes from './presenceRoutes.js'
import progressRoutes from './progressRoutes.js'
import { redis } from './redis.js'
import { rejectUnsafeInput, requireBrowserOrigin } from './security.js'

const app = express()
app.disable('x-powered-by')
app.set('trust proxy', false)
app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: { policy: 'same-site' },
}))
app.use(cors({
  origin(origin, callback) {
    if (!origin || env.origins.has(origin)) {
      callback(null, true)
      return
    }
    callback(null, false)
  },
  credentials: true,
}))
app.use((_req, res, next) => {
  res.set('Cache-Control', 'no-store')
  next()
})
app.use(cookieParser())
app.use(express.json({ limit: '64kb' }))
app.use((req, _res, next) => {
  try {
    if (Array.isArray(req.body)) throw new HttpError(400, 'Invalid request.')
    rejectUnsafeInput(req.body)
    next()
  } catch (error) {
    next(error)
  }
})

app.get('/api/health', (_req, res) => {
  const mongo = mongoose.connection.readyState === 1
  res.status(mongo ? 200 : 503).json({ ok: mongo })
})

app.use('/api/auth', authRoutes)
app.use('/api/me/progress', progressRoutes)
app.use('/api/presence', presenceRoutes)

const me = express.Router()
me.use(requireBrowserOrigin)
me.get('/', requireAuth, (req, res, next) => {
  const userId = accountGuard(req, res)
  User.findById(userId)
    .select('email')
    .lean()
    .then((user) => {
      if (!user || typeof user.email !== 'string') {
        next(new HttpError(401, 'Sign in to continue.'))
        return
      }
      res.json({ id: userId, email: user.email })
    })
    .catch(next)
})
app.use('/api/me', me)

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Not found.' })
})

app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (error instanceof HttpError) {
    if (error.retryAfter) res.set('Retry-After', String(error.retryAfter))
    res.status(error.status).json({ error: error.message })
    return
  }
  if (
    typeof error === 'object' &&
    error !== null &&
    'type' in error &&
    (error as { type?: string }).type === 'entity.parse.failed'
  ) {
    res.status(400).json({ error: 'Invalid request.' })
    return
  }
  console.error('Request failed')
  res.status(500).json({ error: 'Something went wrong.' })
})

async function start(): Promise<void> {
  mongoose.set('strictQuery', true)
  mongoose.set('sanitizeFilter', true)
  try {
    await redis.ping()
  } catch {
    console.error('Could not connect to Redis. Check UPSTASH_REDIS_URL in .env.')
    process.exit(1)
  }
  try {
    await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 8000 })
  } catch {
    console.error('Could not connect to MongoDB. Check MONGODB_URI in .env.')
    process.exit(1)
  }
  await initAuth()
  app.listen(env.apiPort, env.apiHost, () => {
    console.log(`Auth API listening on http://${env.apiHost}:${env.apiPort}`)
  })
}

let redisLogged = false
redis.on('error', () => {
  if (redisLogged) return
  redisLogged = true
  console.error('Redis connection error. Check UPSTASH_REDIS_URL in .env.')
})

start().catch(() => {
  console.error('Server failed to start.')
  process.exit(1)
})
