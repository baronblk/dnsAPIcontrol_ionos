import * as OTPAuth from 'otpauth'
import QRCode from 'qrcode'
import { encrypt, decrypt } from './crypto.js'
import type { EncryptedData } from './crypto.js'

const ISSUER = 'IONOS DNS Manager'
const DIGITS = 6
const PERIOD = 30
const WINDOW = 1  // ±1 step tolerance (±30 seconds)

export interface TotpSetupResult {
  secret: string        // Base32-encoded secret (for manual entry)
  qrDataUrl: string     // data:image/png;base64,... for <img src>
  encryptedSecret: EncryptedData
}

/** Generates a new TOTP secret and QR code data URL for setup. */
export async function generateTotpSetup(username: string): Promise<TotpSetupResult> {
  const totp = new OTPAuth.TOTP({
    issuer: ISSUER,
    label: username,
    algorithm: 'SHA1',
    digits: DIGITS,
    period: PERIOD,
  })
  const uri = totp.toString()
  const qrDataUrl = await QRCode.toDataURL(uri)
  const secret = totp.secret.base32
  const encryptedSecret = encrypt(secret)
  return { secret, qrDataUrl, encryptedSecret }
}

/** Verifies a TOTP code against an encrypted stored secret.
 *  Returns the window delta (0, ±1) on success, or null on failure. */
export function verifyTotpCode(encryptedSecret: EncryptedData, code: string): number | null {
  const secret = decrypt(encryptedSecret)
  const totp = new OTPAuth.TOTP({
    issuer: ISSUER,
    algorithm: 'SHA1',
    digits: DIGITS,
    period: PERIOD,
    secret: OTPAuth.Secret.fromBase32(secret),
  })
  return totp.validate({ token: code, window: WINDOW })
}

/** Returns the current 30-second window identifier for replay protection. */
export function currentTotpWindow(): number {
  return Math.floor(Date.now() / 1000 / PERIOD)
}
