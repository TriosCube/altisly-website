import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'

const [mode, source, destination] = process.argv.slice(2)
const key = process.env.LAUNCH_MATERIALS_KEY || ''
if (!/^[a-f0-9]{64}$/i.test(key)) throw new Error('LAUNCH_MATERIALS_KEY must contain 32 hex-encoded bytes')

const input = await readFile(source)
const secret = Buffer.from(key, 'hex')

if (mode === 'encrypt') {
  const nonce = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', secret, nonce)
  const ciphertext = Buffer.concat([cipher.update(input), cipher.final()])
  await writeFile(destination, Buffer.concat([nonce, cipher.getAuthTag(), ciphertext]), { mode: 0o600 })
} else if (mode === 'decrypt') {
  const decipher = createDecipheriv('aes-256-gcm', secret, input.subarray(0, 12))
  decipher.setAuthTag(input.subarray(12, 28))
  const archive = Buffer.concat([decipher.update(input.subarray(28)), decipher.final()])
  await writeFile(destination, archive, { mode: 0o600 })
} else {
  throw new Error('Specify encrypt or decrypt')
}
