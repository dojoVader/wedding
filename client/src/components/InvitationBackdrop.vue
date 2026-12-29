<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { SHAPES } from '../heartShapes'

// The invitation's background: gold hearts, slightly out of focus, on deep olive.
// x, y: centre, in % of the screen; size: px; turn: degrees. Those marked `wide` sit
// beside the text, so they are left out on phones, where the text fills the width.
const HEARTS = [
  { shape: 'heart', x: 8, y: 17, size: 120, turn: -14 },
  { shape: 'looped', x: 31, y: 9, size: 84, turn: 18 },
  { shape: 'looped', x: 69, y: 11, size: 74, turn: -20 },
  { shape: 'heart', x: 90, y: 15, size: 150, turn: 12 },
  { shape: 'looped', x: 21, y: 42, size: 84, turn: -10, wide: true },
  { shape: 'heart', x: 80, y: 43, size: 74, turn: 14, wide: true },
  { shape: 'looped', x: 13, y: 67, size: 160, turn: 12, wide: true },
  { shape: 'heart', x: 78, y: 70, size: 110, turn: -16, wide: true },
  { shape: 'heart', x: 8, y: 88, size: 96, turn: 8 },
  { shape: 'looped', x: 36, y: 92, size: 90, turn: -12 },
  { shape: 'heart', x: 64, y: 90, size: 78, turn: 16 },
  { shape: 'heart', x: 92, y: 89, size: 136, turn: -8 },
]

// Hearts come into focus near the cursor, or a finger on touch screens: sharp right at
// it, fully blurred from REACH away.
const BLUR = 2.5 // px
const REACH = 380 // px, less on phones
const LINGER = 900 // ms the hearts stay in focus after a finger lifts, so a tap shows
const blurs = ref(HEARTS.map(() => BLUR))
let lingerTimer

function focusNear({ clientX, clientY }) {
  clearTimeout(lingerTimer)
  const reach = Math.min(REACH, innerWidth * 0.6)
  blurs.value = HEARTS.map((h) => {
    const away = Math.hypot((h.x / 100) * innerWidth - clientX, (h.y / 100) * innerHeight - clientY)
    // Anywhere on the heart itself counts as right at it.
    const t = Math.min(1, Math.max(0, (away - h.size / 2) / (reach - h.size / 2)))
    return +(BLUR * t).toFixed(2)
  })
}
const blurAll = () => { blurs.value = HEARTS.map(() => BLUR) }

const onPointer = (e) => { if (e.pointerType !== 'touch') focusNear(e) }
const onTouch = (e) => focusNear(e.touches[0])
function onTouchEnd() {
  clearTimeout(lingerTimer)
  lingerTimer = setTimeout(blurAll, LINGER)
}

const page = document.documentElement
const listeners = [
  [window, 'pointermove', onPointer],
  [page, 'pointerleave', (e) => { if (e.pointerType !== 'touch') blurAll() }],
  [window, 'touchstart', onTouch],
  [window, 'touchmove', onTouch],
  [window, 'touchend', onTouchEnd],
  [window, 'touchcancel', onTouchEnd],
]
onMounted(() => listeners.forEach(([el, type, fn]) => el.addEventListener(type, fn, { passive: true })))
onBeforeUnmount(() => {
  clearTimeout(lingerTimer)
  listeners.forEach(([el, type, fn]) => el.removeEventListener(type, fn))
})
</script>

<template>
  <div class="backdrop" aria-hidden="true">
    <svg
      v-for="(h, i) in HEARTS"
      :key="i"
      viewBox="0 0 100 100"
      :class="{ wide: h.wide }"
      :style="{ left: h.x + '%', top: h.y + '%', '--size': h.size + 'px', '--turn': h.turn + 'deg', filter: `blur(${blurs[i]}px)` }"
    >
      <path v-for="d in SHAPES[h.shape]" :key="d" :d="d" vector-effect="non-scaling-stroke" />
    </svg>
  </div>
</template>

<style scoped>
/* Fixed, so it stays put if the invitation has to scroll on a very short screen */
.backdrop { position: fixed; inset: 0; overflow: hidden; background: radial-gradient(circle at 50% 40%, #66723c, #3b451f 85%); }
svg {
  position: absolute;
  width: var(--size);
  aspect-ratio: 1;
  overflow: visible;
  transform: translate(-50%, -50%) rotate(var(--turn));
  fill: none;
  stroke: #e3c273;
  stroke-width: 2.6;
  stroke-linecap: round;
  transition: filter 0.25s ease-out;
}
@media (max-width: 700px) {
  svg { width: calc(var(--size) * 0.62); }
  .wide { display: none; }
}
</style>
