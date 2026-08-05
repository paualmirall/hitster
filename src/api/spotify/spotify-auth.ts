const SPOTIFY_AUTHORIZE_URL = 'https://accounts.spotify.com/authorize'
const SPOTIFY_TOKEN_URL = 'https://accounts.spotify.com/api/token'

export const SPOTIFY_SCOPES = [
  'playlist-read-private',
  'playlist-read-collaborative',
  'user-library-read',
  'user-top-read',
  'user-read-private',
] as const

export interface SpotifyAuthSession {
  accessToken: string
  refreshToken: string | null
  expiresAt: number
  tokenType: 'Bearer'
}

const AUTH_KEY = 'musicQuiz.auth.v1'
const VERIFIER_KEY = 'musicQuiz.pkceVerifier'
const STATE_KEY = 'musicQuiz.oauthState'

const textEncoder = new TextEncoder()

function base64UrlEncode(bytes: ArrayBuffer): string {
  return btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
}

function randomString(length = 64): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~'
  const values = crypto.getRandomValues(new Uint8Array(length))
  return Array.from(values, (value) => alphabet[value % alphabet.length]).join('')
}

export function getSpotifyClientId(): string {
  return import.meta.env.VITE_SPOTIFY_CLIENT_ID ?? ''
}

export function getSpotifyRedirectUri(): string {
  return import.meta.env.VITE_SPOTIFY_REDIRECT_URI ?? `${location.origin}${location.pathname}`
}

export async function createSpotifyLoginUrl(): Promise<string> {
  const clientId = getSpotifyClientId()
  if (!clientId) throw new Error('Falta configurar VITE_SPOTIFY_CLIENT_ID')

  const verifier = randomString()
  const state = randomString(32)
  const challenge = base64UrlEncode(await crypto.subtle.digest('SHA-256', textEncoder.encode(verifier)))
  sessionStorage.setItem(VERIFIER_KEY, verifier)
  sessionStorage.setItem(STATE_KEY, state)

  const params = new URLSearchParams({
    response_type: 'code',
    client_id: clientId,
    scope: SPOTIFY_SCOPES.join(' '),
    redirect_uri: getSpotifyRedirectUri(),
    state,
    code_challenge_method: 'S256',
    code_challenge: challenge,
  })
  return `${SPOTIFY_AUTHORIZE_URL}?${params.toString()}`
}

export async function exchangeSpotifyCode(code: string, state: string): Promise<SpotifyAuthSession> {
  const expectedState = sessionStorage.getItem(STATE_KEY)
  const verifier = sessionStorage.getItem(VERIFIER_KEY)
  if (!expectedState || expectedState !== state || !verifier) throw new Error('Respuesta OAuth no válida')

  const response = await fetch(SPOTIFY_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: getSpotifyRedirectUri(),
      client_id: getSpotifyClientId(),
      code_verifier: verifier,
    }),
  })
  if (!response.ok) throw new Error(`Spotify token error ${response.status}`)
  const payload: { access_token: string; refresh_token?: string; expires_in: number; token_type: 'Bearer' } = await response.json()
  const session = { accessToken: payload.access_token, refreshToken: payload.refresh_token ?? null, expiresAt: Date.now() + payload.expires_in * 1000, tokenType: payload.token_type }
  saveSpotifySession(session)
  sessionStorage.removeItem(VERIFIER_KEY)
  sessionStorage.removeItem(STATE_KEY)
  return session
}

export function saveSpotifySession(session: SpotifyAuthSession): void {
  sessionStorage.setItem(AUTH_KEY, JSON.stringify(session))
}

export function readSpotifySession(): SpotifyAuthSession | null {
  const raw = sessionStorage.getItem(AUTH_KEY)
  return raw ? (JSON.parse(raw) as SpotifyAuthSession) : null
}

export function clearSpotifySession(): void {
  sessionStorage.removeItem(AUTH_KEY)
  sessionStorage.removeItem(VERIFIER_KEY)
  sessionStorage.removeItem(STATE_KEY)
}
