import dotenv from 'dotenv' // Its job is to read variables from your .env file and put them inside process.env
import path from 'node:path' // It helps you work with file and directory paths.
import { fileURLToPath } from 'node:url' // It converts a file URL into a normal filesystem path.

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
dotenv.config({ path: path.join(root, '.env') }) // ut when you provide a path, it knows exactly which .env file to load, regardless of where you start your Node.js process.

function required(name: string, missing: string[]): string {
  const value = process.env[name]?.trim() ?? '' // Get the environment variable, remove unnecessary spaces, and if it doesn't exist, use an empty string.
  if (!value) missing.push(name)
  return value
}

const missing: string[] = []
const mongoUri = required('MONGODB_URI', missing)
const redisUrl = required('UPSTASH_REDIS_URL', missing)
const sessionSecret = required('SESSION_SECRET', missing)
const clientUrl = (process.env.CLIENT_URL?.trim() || 'http://localhost:8443').replace(/\/$/, '') // url for client connection
const appUrl = (process.env.APP_URL?.trim() || clientUrl).replace(/\/$/, '')
const apiPort = Number(process.env.PORT || process.env.API_PORT || 4000) // Why Number()? Because environment variables are always strings.
const apiHost = process.env.API_HOST?.trim() || '0.0.0.0'

if (missing.length > 0) { // if any env is missing
  console.error(
    `Missing ${missing.join(', ')} in .env. Add those values, then start the server again.`, // Converts the array into a string.
  )
  process.exit(1)
}

if (!/^mongodb(\+srv)?:\/\//.test(mongoUri)) { // This checks whether your MongoDB URL has a valid-looking prefix.
  console.error('MONGODB_URI must start with mongodb:// or mongodb+srv://')
  process.exit(1)
}

if (!/^rediss?:\/\//.test(redisUrl)) {
  console.error('UPSTASH_REDIS_URL must be the Redis URL from Upstash (redis:// or rediss://).')
  process.exit(1)
}

if (sessionSecret.length < 32) {
  console.error('SESSION_SECRET must be at least 32 characters. Generate one with: openssl rand -base64 48')
  process.exit(1)
}

if (!Number.isInteger(apiPort) || apiPort < 1 || apiPort > 65535) { // Conditions for port we have 4000
  console.error('API_PORT must be a valid port number.')
  process.exit(1)
}

function allowedOrigins(url: string): Set<string> {
  const origins = new Set<string>([url])
  try {
    const parsed = new URL(url) // new URL() is a built-in JavaScript URL parser. It breaks a URL into individual parts
    const port = parsed.port ? `:${parsed.port}` : ''
    if (parsed.hostname === 'localhost') origins.add(`${parsed.protocol}//127.0.0.1${port}`)
    if (parsed.hostname === '127.0.0.1') origins.add(`${parsed.protocol}//localhost${port}`)
  } catch {
    console.error('CLIENT_URL must be an absolute URL, for example http://localhost:8443')
    process.exit(1)
  }
  return origins
}

const smtpHost = process.env.SMTP_HOST?.trim() ?? ''
const smtpPort = Number(process.env.SMTP_PORT || 587)
const smtpUser = process.env.SMTP_USER?.trim() ?? ''
const smtpPass = process.env.SMTP_PASS ?? ''
const smtpFrom = (process.env.SMTP_FROM?.trim() || smtpUser).trim()
const resendApiKey = process.env.RESEND_API_KEY?.trim() ?? ''
const emailFrom = process.env.EMAIL_FROM?.trim() ?? ''

export const env = { // You're creating one object containing all your application configuration
  mongoUri,
  redisUrl,
  sessionSecret,
  clientUrl,
  appUrl,
  apiPort,
  apiHost,
  firebaseProjectId: process.env.FIREBASE_PROJECT_ID?.trim() ?? '',
  origins: allowedOrigins(clientUrl),
  cookieSecure: process.env.COOKIE_SECURE
    ? process.env.COOKIE_SECURE === 'true'
    : clientUrl.startsWith('https://'),
  isProduction: process.env.NODE_ENV === 'production',
  smtp: smtpHost
    ? {
        host: smtpHost,
        port: smtpPort,
        user: smtpUser,
        pass: smtpPass,
        from: smtpFrom,
      }
    : null,
  resend: resendApiKey && emailFrom ? { apiKey: resendApiKey, from: emailFrom } : null,
}
