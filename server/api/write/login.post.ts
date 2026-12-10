import { readBody, setCookie, createError, getRequestIP, setResponseHeader } from 'h3'
import {
  authenticateWriteAccount, createWriteSessionValue, WRITE_SESSION_COOKIE, WRITE_SESSION_MAX_AGE,
} from '~/server/utils/writeAuth'

const windowMs = 10 * 60 * 1000
const attempts = new Map<string, { count: number; until: number }>()

export default defineEventHandler(async (event) => {
  const ip = getRequestIP(event, { xForwardedFor: true }) || 'unknown'
  const now = Date.now()
  const previous = attempts.get(ip)
  if (attempts.size >= 4096) {
    for (const [key, attempt] of attempts) {
      if (attempt.until <= now) attempts.delete(key)
    }
  }
  const attempt = previous && previous.until > now ? previous : { count: 0, until: now + windowMs }
  if (attempt.count >= 12 || (attempts.size >= 4096 && !attempts.has(ip))) {
    setResponseHeader(event, 'Retry-After', Math.ceil((attempt.until - now) / 1000))
    throw createError({ statusCode: 429, statusMessage: 'Too many sign-in attempts' })
  }
  attempt.count++
  attempts.set(ip, attempt)

  const body = await readBody(event).catch(() => null)
  const username = typeof body?.username === 'string' ? body.username : ''
  const password = typeof body?.password === 'string' ? body.password : ''
  const account = await authenticateWriteAccount(username, password)
  if (!account) throw createError({ statusCode: 401, statusMessage: 'Invalid credentials' })
  attempts.delete(ip)

  setCookie(event, WRITE_SESSION_COOKIE, createWriteSessionValue(account), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: WRITE_SESSION_MAX_AGE,
  })
  return { success: true, name: account.name }
})
