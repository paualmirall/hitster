export interface PreviewTrack { preview_url: string | null; name: string }

export class SpotifyPreviewProvider {
  private audio: HTMLAudioElement | null = null
  canPlay(track: PreviewTrack): boolean { return Boolean(track.preview_url) }
  preload(track: PreviewTrack): void { if (track.preview_url) { const audio = new Audio(track.preview_url); audio.preload = 'metadata' } }
  async play(track: PreviewTrack, seconds = 7): Promise<void> {
    if (!track.preview_url) throw new Error('La canción no tiene preview')
    this.stop()
    this.audio = new Audio(track.preview_url)
    await this.audio.play()
    window.setTimeout(() => this.stop(), seconds * 1000)
  }
  stop(): void { this.audio?.pause(); this.audio = null }
}
