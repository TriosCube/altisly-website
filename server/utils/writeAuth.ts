import { createHmac, scrypt, scryptSync, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

export const WRITE_SESSION_COOKIE = 'altisly_write_session'
export const WRITE_SESSION_MAX_AGE = 8 * 60 * 60

type WriteAccount = { email: string; name: string; salt: string; hash: string }

const isProd = process.env.NODE_ENV === 'production'
const secret = process.env.BLOG_ADMIN_SESSION_SECRET || (isProd ? '' : 'altisly-write-session-secret')
const deriveKey = promisify(scrypt)
const dummySalt = '00000000000000000000000000000000'

function loadAccounts(): Map<string, WriteAccount> {
  const value = process.env.BLOG_ADMIN_ACCOUNTS
  if (!value && !isProd) {
    const email = (process.env.BLOG_ADMIN_USERNAME || 'editor').toLowerCase()
    const hash = scryptSync(process.env.BLOG_ADMIN_PASSWORD || 'altisly-write', dummySalt, 32).toString('hex')
    return new Map([[email, { email, name: 'Editor', salt: dummySalt, hash }]])
  }
  if (!value || !secret) return new Map()
  try {
    const list: WriteAccount[] = JSON.parse(Buffer.from(value, 'base64url').toString('utf8'))
    const accounts = new Map<string, WriteAccount>()
    for (const account of list) {
      const email = account.email.trim().toLowerCase()
      if (!email || accounts.has(email) || !account.name.trim()
        || !/^[a-f0-9]{32}$/.test(account.salt) || !/^[a-f0-9]{64}$/.test(account.hash)) return new Map()
      accounts.set(email, { ...account, email })
    }
    return accounts
  } catch {
    return new Map()
  }
}

const accounts = loadAccounts()

export async function authenticateWriteAccount(username: string, password: string) {
  if (!secret || !username || !password || username.length > 254 || password.length > 256) return null
  const account = accounts.get(username.trim().toLowerCase())
  const key = await deriveKey(password, account?.salt ?? dummySalt, 32) as Buffer
  const hash = account ? Buffer.from(account.hash, 'hex') : Buffer.alloc(32)
  return timingSafeEqual(key, hash) && account ? account : null
}

function signSession(payload: string, account: WriteAccount) {
  return createHmac('sha256', secret).update(payload).update('.').update(account.hash).digest()
}

export function createWriteSessionValue(account: WriteAccount) {
  const expires = Date.now() + WRITE_SESSION_MAX_AGE * 1000
  const payload = Buffer.from(JSON.stringify([account.email, expires])).toString('base64url')
  return `${payload}.${signSession(payload, account).toString('base64url')}`
}

export function getWriteSessionAccount(value: string | undefined) {
  if (!secret || !value || value.length > 512) return null
  const [payload, signature, extra] = value.split('.')
  if (!payload || !/^[\w-]{43}$/.test(signature || '') || extra !== undefined) return null
  try {
    const [email, expires] = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
    const account = accounts.get(email)
    if (!account || !Number.isSafeInteger(expires) || expires <= Date.now()) return null
    const provided = Buffer.from(signature, 'base64url')
    return timingSafeEqual(provided, signSession(payload, account)) ? account : null
  } catch {
    return null
  }
}

export const isValidWriteSession = (value: string | undefined) => Boolean(getWriteSessionAccount(value))
