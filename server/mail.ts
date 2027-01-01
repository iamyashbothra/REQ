import nodemailer from 'nodemailer'
import { env } from './env.js'
import { HttpError } from './httpError.js'

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function transport() {
  if (!env.smtp) return null
  return nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.port === 465,
    auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.pass } : undefined,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 10_000,
  })
}

async function deliverWithResend(
  to: string,
  subject: string,
  text: string,
  html: string,
): Promise<void> {
  if (!env.resend?.apiKey || !env.resend.from) {
    throw new HttpError(503, 'Resend is incomplete. Set RESEND_API_KEY and EMAIL_FROM in the server environment.')
  }
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.resend.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: env.resend.from,
      to: [to],
      subject,
      text,
      html,
    }),
    signal: AbortSignal.timeout(10_000),
  })

  if (!response.ok) {
    console.error('Resend email API request failed', response.status)
    throw new HttpError(503, 'Could not send email. Try again in a moment.')
  }
}

async function deliver(to: string, subject: string, text: string, html: string): Promise<void> {
  if (env.resend) {
    await deliverWithResend(to, subject, text, html)
    return
  }

  const mailer = transport()
  if (!mailer || !env.smtp?.from) {
    throw new HttpError(503, 'Email is not configured yet. Add an email provider configuration.')
  }
  await mailer.sendMail({
    from: env.smtp.from,
    to,
    subject,
    text,
    html,
  })
}

export async function sendVerificationEmail(email: string, link: string): Promise<void> {
  const safeLink = escapeHtml(link)
  await deliver(
    email,
    'Verify your React Dojo account',
    `Open this link to verify your email and create your account:\n\n${link}\n\nThis link expires in 24 hours. If you did not sign up, ignore this email.`,
    `<p>Open this link to verify your email and create your account.</p><p><a href="${safeLink}">Verify email</a></p><p>This link expires in 24 hours. If you did not sign up, ignore this email.</p>`,
  )
}

export async function sendExistingAccountEmail(email: string): Promise<void> {
  await deliver(
    email,
    'Sign in to React Dojo',
    'An account with this email already exists. Sign in with your password. If you did not try to sign up, you can ignore this email.',
    '<p>An account with this email already exists. Sign in with your password.</p><p>If you did not try to sign up, you can ignore this email.</p>',
  )
}
