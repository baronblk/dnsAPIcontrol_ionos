// Augment express-session with our custom session fields
declare module 'express-session' {
  interface SessionData {
    userId: number
    username: string
    role: 'admin' | 'user'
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
  created_at: number
  updated_at: number
}

export interface UserPublic {
  id: number
  username: string
  role: 'admin' | 'user'
  ionos_api_prefix: string | null
  hasCredentials: boolean
  created_at: number
  updated_at: number
}
