// Augment express-session with our custom session fields
declare module 'express-session' {
  interface SessionData {
    userId: number
    username: string
    role: 'admin' | 'user'
    totpPending: boolean     // password verified, TOTP not yet confirmed
    pendingUserId: number    // user ID during TOTP challenge
    totpSetupSecret: string  // temporary encrypted TOTP secret during setup
    totpSetupIv: string
    totpSetupTag: string
  }
}

export interface User {
  id: number
  username: string
  password_hash: string
  role: 'admin' | 'user'
  ionos_api_prefix: string | null
  ionos_api_secret_enc: string | null
  ionos_api_secret_iv: string | null
  ionos_api_secret_tag: string | null
  totp_secret_enc: string | null
  totp_secret_iv: string | null
  totp_secret_tag: string | null
  totp_enabled: 0 | 1
  created_at: number
  updated_at: number
}

export interface UserPublic {
  id: number
  username: string
  role: 'admin' | 'user'
  ionos_api_prefix: string | null
  hasCredentials: boolean
  totpEnabled: boolean
  created_at: number
  updated_at: number
}
