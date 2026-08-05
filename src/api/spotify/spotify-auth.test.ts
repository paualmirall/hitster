import { describe, expect, it, vi } from 'vitest'
import { clearSpotifySession, readSpotifySession, saveSpotifySession } from './spotify-auth'

describe('spotify auth session storage', () => {
  it('stores auth only in sessionStorage', () => {
    const localSpy = vi.spyOn(Storage.prototype, 'setItem')
    const session = { accessToken: 'access', refreshToken: 'refresh', expiresAt: 123, tokenType: 'Bearer' as const }
    saveSpotifySession(session)
    expect(readSpotifySession()).toEqual(session)
    expect(localStorage.getItem('musicQuiz.auth.v1')).toBeNull()
    expect(localSpy).toHaveBeenCalled()
    clearSpotifySession()
  })
})
