import { getCookie } from 'h3'
import { getWriteSessionAccount, WRITE_SESSION_COOKIE } from '~/server/utils/writeAuth'

export default defineEventHandler((event) => {
  const account = getWriteSessionAccount(getCookie(event, WRITE_SESSION_COOKIE))
  return { authenticated: Boolean(account), name: account?.name ?? '' }
})
