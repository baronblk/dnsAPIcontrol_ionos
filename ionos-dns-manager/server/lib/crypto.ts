import { randomBytes, createCipheriv, createDecipheriv } from 'crypto'

const ALGORITHM = 'aes-256-gcm'
const IV_LENGTH = 12   // 96-bit IV recommended for GCM
const TAG_LENGTH = 16  // 128-bit authentication tag

function getKey(): Buffer {
  const hex = process.env.ENCRYPTION_KEY
  if (!hex) throw new Error('ENCRYPTION_KEY environment variable is required')
  const buf = Buffer.from(hex, 'hex')
  if (buf.length !== 32) {
    throw new Error('ENCRYPTION_KEY must be a 64-character hex string (32 bytes). Generate with: openssl rand -hex 32')
  }
  return buf
}

export interface EncryptedData {
  enc: string  // Base64 ciphertext
  iv: string   // Base64 IV
  tag: string  // Base64 GCM auth tag
}

export function encrypt(plaintext: string): EncryptedData {
  const key = getKey()
  const iv = randomBytes(IV_LENGTH)
  const cipher = createCipheriv(ALGORITHM, key, iv, { authTagLength: TAG_LENGTH })
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()])
  return {
    enc: encrypted.toString('base64'),
    iv: iv.toString('base64'),
    tag: cipher.getAuthTag().toString('base64'),
  }
}

export function decrypt(data: EncryptedData): string {
  const key = getKey()
  const decipher = createDecipheriv(
    ALGORITHM,
    key,
    Buffer.from(data.iv, 'base64'),
    { authTagLength: TAG_LENGTH },
  )
  decipher.setAuthTag(Buffer.from(data.tag, 'base64'))
  return Buffer.concat([
    decipher.update(Buffer.from(data.enc, 'base64')),
    decipher.final(),
  ]).toString('utf8')
}
