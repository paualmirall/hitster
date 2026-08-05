export interface MusicBrainzIsrcResult { isrc: string; recordings?: { id: string; title: string; length?: number; 'artist-credit'?: { name: string }[]; releases?: { date?: string; country?: string }[] }[] }

let nextStart = 0

export async function lookupIsrc(isrc: string): Promise<MusicBrainzIsrcResult> {
  const waitMs = Math.max(0, nextStart - Date.now())
  if (waitMs) await new Promise((resolve) => setTimeout(resolve, waitMs))
  nextStart = Date.now() + 1000
  const response = await fetch(`https://musicbrainz.org/ws/2/isrc/${encodeURIComponent(isrc)}?fmt=json`, { headers: { Accept: 'application/json' } })
  if (!response.ok) throw new Error(`MusicBrainz error ${response.status}`)
  return response.json() as Promise<MusicBrainzIsrcResult>
}
