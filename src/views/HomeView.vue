<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { clearSpotifySession, createSpotifyLoginUrl, exchangeSpotifyCode, readSpotifySession } from '../api/spotify/spotify-auth'
import { SpotifyClient, type SpotifyProfile, type SpotifyTrack } from '../api/spotify/spotify-client'
import { lookupIsrc, type MusicBrainzIsrcResult } from '../api/musicbrainz/musicbrainz-client'
import { SpotifyPreviewProvider } from '../audio/spotify-preview-provider'

const client = new SpotifyClient()
const player = new SpotifyPreviewProvider()
const profile = ref<SpotifyProfile | null>(null)
const tracks = ref<SpotifyTrack[]>([])
const musicBrainz = ref<MusicBrainzIsrcResult | null>(null)
const error = ref<string | null>(null)
const loading = ref(false)

async function login() { location.href = await createSpotifyLoginUrl() }
function logout() { clearSpotifySession(); profile.value = null; tracks.value = []; musicBrainz.value = null }
async function loadDemo() {
  loading.value = true; error.value = null
  try {
    profile.value = await client.getProfile()
    tracks.value = await client.getTenPreviewTracks()
    const isrc = tracks.value.find((track) => track.external_ids?.isrc)?.external_ids?.isrc
    musicBrainz.value = isrc ? await lookupIsrc(isrc) : null
  } catch (err) { error.value = err instanceof Error ? err.message : 'Error desconocido' }
  finally { loading.value = false }
}

onMounted(async () => {
  const params = new URLSearchParams(location.search)
  const code = params.get('code')
  const state = params.get('state')
  if (code && state) {
    await exchangeSpotifyCode(code, state)
    history.replaceState(null, '', `${location.pathname}${location.hash || '#/'}`)
  }
  if (readSpotifySession()) await loadDemo()
})
</script>

<template>
  <main class="shell">
    <section class="hero">
      <p class="eyebrow">Fase 0 · prueba técnica</p>
      <h1>Music Quiz</h1>
      <p>Conecta Spotify con OAuth PKCE, recupera 10 canciones con preview, reproduce audio directo y consulta MusicBrainz por ISRC.</p>
      <button v-if="!profile" @click="login">Entrar con Spotify</button>
      <button v-else class="secondary" @click="logout">Cerrar sesión</button>
    </section>

    <p v-if="loading">Validando Spotify y MusicBrainz…</p>
    <p v-if="error" role="alert" class="error">{{ error }}</p>

    <section v-if="profile" class="card">
      <img v-if="profile.images?.[0]" :src="profile.images[0].url" alt="" />
      <h2>Hola, {{ profile.display_name ?? profile.id }}</h2>
      <p>Sesión guardada en sessionStorage. Los tokens no se escriben en localStorage.</p>
    </section>

    <section v-if="tracks.length" class="grid">
      <article v-for="track in tracks" :key="track.id" class="track">
        <h3>{{ track.name }}</h3>
        <p>{{ track.artists.map((artist) => artist.name).join(', ') }}</p>
        <button @click="player.play(track, 7)">Reproducir preview</button>
        <a :href="track.external_urls.spotify" target="_blank" rel="noreferrer">Abrir en Spotify</a>
      </article>
    </section>

    <section v-if="musicBrainz" class="card">
      <h2>MusicBrainz OK</h2>
      <p>ISRC {{ musicBrainz.isrc }} · {{ musicBrainz.recordings?.length ?? 0 }} grabaciones encontradas</p>
    </section>
  </main>
</template>
