<script setup>
// Line-drawn hearts and butterflies that float up as the invitation opens. They sit
// invisible until InvitationEnvelope starts opening (.opening).
const SHAPES = {
  // One pen stroke, with the ends crossing at the bottom
  heart: ['M46 92 C40 74 8 56 8 32 C8 12 36 6 48 34 C58 4 92 8 90 34 C88 58 58 72 40 96'],
  // A heart that ends in a small loop
  looped: ['M50 86 C24 66 6 48 12 28 C18 10 42 12 50 36 C56 12 84 8 90 28 C96 52 66 70 48 88 C40 98 28 94 34 86 C40 78 56 88 70 94'],
  // Two hearts, one inside the other
  double: [
    'M40 90 C34 70 4 56 6 32 C8 12 34 10 42 34 C50 10 78 12 78 34 C78 56 48 70 40 90',
    'M60 84 C56 70 34 62 36 46 C38 32 56 32 60 48 C66 32 86 34 86 48 C86 64 66 70 60 84',
  ],
  butterfly: [
    'M50 64 C36 28 8 22 8 42 C8 58 34 62 50 64 C64 62 92 54 92 36 C92 18 62 30 50 64 C40 66 22 74 28 84 C34 92 48 78 50 64 C54 78 68 88 74 78 C78 68 62 64 50 64',
  ],
}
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
