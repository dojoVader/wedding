<script setup>
import { SHAPES } from '../heartShapes'

// Line-drawn hearts and butterflies that float up as the invitation opens. They sit
// invisible until InvitationEnvelope starts opening (.opening).
const GOLD = '#c9a24b'
const SILVER = '#b4b4b4'

// x: % across the screen, size: px, rise: how far up it floats (% of the screen height),
// delay: seconds after the click, turn: degrees
const HEARTS = [
  { shape: 'double', x: 2, size: 120, rise: 62, delay: 0.55, turn: -12, colour: SILVER },
  { shape: 'looped', x: 9, size: 84, rise: 78, delay: 0.7, turn: 10, colour: GOLD },
  { shape: 'heart', x: 17, size: 130, rise: 70, delay: 0.5, turn: 14, colour: SILVER },
  { shape: 'butterfly', x: 25, size: 64, rise: 58, delay: 0.8, turn: -16, colour: GOLD },
  { shape: 'heart', x: 32, size: 104, rise: 76, delay: 0.45, turn: 18, colour: GOLD },
  { shape: 'looped', x: 38, size: 92, rise: 56, delay: 0.75, turn: -10, colour: SILVER },
  { shape: 'butterfly', x: 46, size: 78, rise: 66, delay: 0.35, turn: 12, colour: SILVER },
  { shape: 'heart', x: 54, size: 136, rise: 72, delay: 0.4, turn: -14, colour: GOLD },
  { shape: 'double', x: 62, size: 110, rise: 80, delay: 0.6, turn: 8, colour: SILVER },
  { shape: 'looped', x: 70, size: 140, rise: 64, delay: 0.35, turn: -18, colour: GOLD },
  { shape: 'butterfly', x: 78, size: 70, rise: 74, delay: 0.5, turn: 20, colour: GOLD },
  { shape: 'heart', x: 84, size: 118, rise: 60, delay: 0.7, turn: 12, colour: SILVER },
  { shape: 'double', x: 92, size: 100, rise: 76, delay: 0.45, turn: -8, colour: GOLD },
]
</script>

<template>
  <div class="hearts" aria-hidden="true">
    <svg
      v-for="(h, i) in HEARTS"
      :key="i"
      viewBox="0 0 100 100"
      :style="{
        left: h.x + '%',
        width: `min(${h.size}px, ${h.size / 5}vw)`,
        stroke: h.colour,
        '--rise': `-${h.rise}vh`,
        '--delay': `${h.delay}s`,
        '--turn': `${h.turn}deg`,
      }"
    >
      <path v-for="d in SHAPES[h.shape]" :key="d" :d="d" vector-effect="non-scaling-stroke" />
    </svg>
  </div>
</template>

<style scoped>
.hearts { position: absolute; inset: 0; overflow: hidden; pointer-events: none; }
svg {
  position: absolute;
  bottom: -40px;
  min-width: 44px;
  aspect-ratio: 1;
  overflow: visible;
  fill: none;
  stroke-width: 1.6;
  stroke-linecap: round;
  opacity: 0;
}
.opening svg { animation: float-up 1.2s var(--delay) cubic-bezier(0.2, 0.6, 0.4, 1) both; }
@keyframes float-up {
  from { opacity: 0; transform: translateY(60px) rotate(0) scale(0.85); }
  20% { opacity: 0.85; }
  55% { opacity: 0.7; }
  to { opacity: 0; transform: translateY(var(--rise)) rotate(var(--turn)) scale(1.1); }
}
</style>
