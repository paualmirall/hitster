import { readSpotifySession, saveSpotifySession, type SpotifyAuthSession, getSpotifyClientId } from './spotify-auth'

const API_BASE = 'https://api.spotify.com/v1'
const TOKEN_URL = 'https://accounts.spotify.com/api/token'

export interface SpotifyProfile { id: string; display_name: string | null; images?: { url: string }[] }
export interface SpotifyTrack { id: string; name: string; preview_url: string | null; duration_ms: number; external_urls: { spotify: string }; uri: string; album: { id: string; name: string; release_date: string; release_date_precision: 'year' | 'month' | 'day'; images: { url: string }[] }; artists: { id: string; name: string; external_urls: { spotify: string } }[]; external_ids?: { isrc?: string } }

async function refresh(session: SpotifyAuthSession): Promise<SpotifyAuthSession> {
  if (!session.refreshToken) throw new Error('No hay refresh token')
  const response = await fetch(TOKEN_URL, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: session.refreshToken, client_id: getSpotifyClientId() }) })
  if (!response.ok) throw new Error(`Spotify refresh error ${response.status}`)
  const payload: { access_token: string; refresh_token?: string; expires_in: number; token_type: 'Bearer' } = await response.json()
  const refreshed = { accessToken: payload.access_token, refreshToken: payload.refresh_token ?? session.refreshToken, expiresAt: Date.now() + payload.expires_in * 1000, tokenType: payload.token_type }
  saveSpotifySession(refreshed)
  return refreshed
}

export class SpotifyClient {
  private async request<T>(path: string, retried = false): Promise<T> {
    let session = readSpotifySession()
    if (!session) throw new Error('No hay sesión de Spotify')
    if (session.expiresAt - 30_000 < Date.now()) session = await refresh(session)
    const response = await fetch(`${API_BASE}${path}`, { headers: { Authorization: `Bearer ${session.accessToken}` } })
    if (response.status === 401 && !retried) { await refresh(session); return this.request<T>(path, true) }
    if (response.status === 429) {
      const retryAfter = Number(response.headers.get('Retry-After') ?? '1')
      await new Promise((resolve) => setTimeout(resolve, retryAfter * 1000))
      return this.request<T>(path, retried)
    }
    if (!response.ok) throw new Error(`Spotify API error ${response.status}`)
    return response.json() as Promise<T>
  }

  getProfile(): Promise<SpotifyProfile> { return this.request('/me') }

  async getTenPreviewTracks(): Promise<SpotifyTrack[]> {
    const data = await this.request<{ items: { track: SpotifyTrack | null }[] }>('/me/tracks?limit=50')
    return data.items.map((item) => item.track).filter((track): track is SpotifyTrack => Boolean(track?.preview_url)).slice(0, 10)
  }
}
