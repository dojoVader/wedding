<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'

/**
 * Plays a list of mp3 files one after another.
 *
 * tracks: [{ title: 'Processional', src: 'music/processional.mp3' }, ...]
 *   Relative src paths are resolved against the site base (files live in /public).
 * loop:   start again from the first track after the last one ends.
 * autoplay: start playing when the page opens. Browsers block sound until the
 *   visitor interacts with the page, so if that happens we start on their
 *   first tap / click / keypress instead.
 */
const props = defineProps({
  tracks: { type: Array, required: true },
  loop: { type: Boolean, default: true },
  autoplay: { type: Boolean, default: true },
})

const root = ref(null)
const audio = ref(null)
const index = ref(0)
const playing = ref(false)

const track = computed(() => props.tracks[index.value] ?? null)
const hasTracks = computed(() => props.tracks.length > 0)

const resolve = (src) =>
  /^(https?:|data:|blob:|\/)/.test(src) ? src : `${import.meta.env.BASE_URL}${src}`

function load(i, autoplay) {
  if (!hasTracks.value) return
  index.value = (i + props.tracks.length) % props.tracks.length
  const el = audio.value
  el.src = resolve(track.value.src)
  el.load()
  if (autoplay) play()
}

async function play() {
  try {
    await audio.value.play()
    return true
  } catch {
    playing.value = false // blocked by the browser or file missing
    return false
  }
}

// Fallback for blocked autoplay: start on the first interaction anywhere.
const unlockEvents = ['pointerdown', 'keydown', 'touchend']
function onFirstInteraction(e) {
  removeUnlock()
  // A click on the player itself is handled by its own button.
  if (root.value?.contains(e.target)) return
  if (audio.value?.paused) play()
}
function addUnlock() {
  unlockEvents.forEach((t) => window.addEventListener(t, onFirstInteraction, { capture: true }))
}
function removeUnlock() {
  unlockEvents.forEach((t) => window.removeEventListener(t, onFirstInteraction, { capture: true }))
}

async function startAutoplay() {
  load(0, false)
  if (!hasTracks.value) return
  if (!(await play())) addUnlock()
}

function toggle() {
  if (!hasTracks.value) return
  audio.value.paused ? play() : audio.value.pause()
}

function onEnded() {
  const last = index.value === props.tracks.length - 1
  if (last && !props.loop) {
    playing.value = false
    return
  }
  load(index.value + 1, true)
}

onMounted(() => (props.autoplay ? startAutoplay() : load(0, false)))
onBeforeUnmount(() => {
  removeUnlock()
  audio.value?.pause()
})

// If the playlist itself changes, start over from the top.
watch(() => props.tracks, () => load(0, false))
</script>

<template>
  <div ref="root" class="player" :class="{ 'is-playing': playing }">
    <audio ref="audio" preload="metadata" @play="playing = true" @pause="playing = false" @ended="onEnded" />

    <button
      type="button"
      :aria-label="`${playing ? 'Pause' : 'Play'}: ${track ? track.title : 'no songs yet'}`"
      :disabled="!hasTracks"
      @click="toggle"
    >
      <svg v-if="!playing" viewBox="0 0 12 12" aria-hidden="true">
        <path d="M3 1.5 L10.5 6 L3 10.5 Z" />
      </svg>
      <svg v-else viewBox="0 0 12 12" aria-hidden="true">
        <rect x="2.5" y="1.5" width="2.5" height="9" rx="0.5" />
        <rect x="7" y="1.5" width="2.5" height="9" rx="0.5" />
      </svg>
      <span class="title">{{ track ? track.title : 'No songs yet' }}</span>
    </button>
  </div>
</template>

<style scoped>
/* Pinned to the bottom-left corner of the window, under the mobile menu (z-index 100+) */
.player {
  position: fixed;
  left: calc(20px + env(safe-area-inset-left));
  bottom: calc(20px + env(safe-area-inset-bottom));
  z-index: 40;
}

/* A small pill: play/pause icon and the song title */
button {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  max-width: min(320px, calc(100vw - 40px));
  height: 38px;
  padding: 0 20px 0 16px;
  font-family: var(--menu);
  font-size: 14px;
  letter-spacing: 0.02em;
  color: var(--cream);
  background: var(--olive-dark);
  border: 0;
  border-radius: 999px;
  box-shadow: 0 2px 10px rgba(89, 64, 43, 0.18);
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}
/* One colour throughout while a song plays, even with the pointer still on it */
.is-playing button:hover { filter: none; }
button:disabled { opacity: 0.5; cursor: default; }
button:focus-visible { outline: 2px solid var(--olive-dark); outline-offset: 3px; }

svg { flex: none; width: 11px; height: 11px; fill: currentColor; }
.title { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
</style>
