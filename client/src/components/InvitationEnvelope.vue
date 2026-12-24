<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { img } from '../assets'
import InvitationHearts from './InvitationHearts.vue'

/**
 * The invitation shown over the site on someone's first visit (see App.vue).
 *
 * PHOTOS: left, centre and right. Put files in public/images and name them here;
 * `position` is the part to keep when the photo is cropped to the card.
 */
const PHOTOS = [
  { src: 'garden-painting.jpg', position: '0% 50%' },
  { src: 'garden-painting.jpg', position: '55% 50%' },
  { src: 'garden-painting.jpg', position: '100% 50%' },
]

// open: the button was clicked; reveal: the site is about to show; done: all finished
const emit = defineEmits(['open', 'reveal', 'done'])
const paper = ref(null)
const opening = ref(false)
const revealing = ref(false)

function open() {
  opening.value = true
  emit('open')
}
// The page's own animation only starts after the hearts (see the styles), so follow it
// rather than keep a second set of timings here.
function onRevealStart() {
  revealing.value = true
  unlockScroll()
  emit('reveal')
}
const unlockScroll = () => { document.documentElement.style.overflow = '' }

onMounted(() => {
  // The site behind doesn't scroll, and keyboard users start here.
  document.documentElement.style.overflow = 'hidden'
  paper.value.focus({ preventScroll: true })
})
onBeforeUnmount(unlockScroll)
</script>

<template>
  <div class="envelope" :class="{ opening, revealing }">
    <div
      ref="paper"
      class="paper"
      role="dialog"
      aria-modal="true"
      aria-label="Wedding invitation"
      tabindex="-1"
      @animationstart.self="onRevealStart"
      @animationend.self="$emit('done')"
    >
      <div class="flap" aria-hidden="true"><div class="seal">A&amp;A</div></div>
      <div class="inner">
        <div class="photos" aria-hidden="true">
          <div v-for="(p, i) in PHOTOS" :key="i" class="photo" :class="['left', 'centre', 'right'][i]">
            <img :src="img(p.src)" alt="" :style="{ objectPosition: p.position }" />
          </div>
        </div>

        <p class="caps">You are invited to celebrate</p>
        <h1>Adeyinka <span class="and">&amp;</span> Aderemi</h1>
        <div class="rule" aria-hidden="true">
          <svg viewBox="0 0 12 12"><path d="M6 0 L6.9 5.1 L12 6 L6.9 6.9 L6 12 L5.1 6.9 L0 6 L5.1 5.1 Z" /></svg>
        </div>
        <p class="caps date">Saturday, March 27, 2027</p>
        <button type="button" :disabled="opening" @click="open">View our invitation</button>
      </div>
    </div>
    <InvitationHearts />
  </div>
</template>

<style scoped>
.envelope {
  position: fixed;
  inset: 0;
  width: 100vw; /* so it doesn't shift sideways when the site's scrollbar comes back */
  z-index: 200; /* above the menu (100+) and the music player */
}
.paper {
  /* Width of the centre photo; everything around it is sized from this, to fit any screen */
  --w: min(316px, 46vw, 34.6vh);
  --gold: #b8924a;
  position: absolute;
  inset: 0;
  overflow: hidden auto;
  background: #fff;
  color: #2b2820;
  outline: none;
}

/* The open envelope flap, pointing down behind the photos */
.flap {
  position: absolute;
  top: 0;
  left: 50%;
  width: calc(var(--w) * 1.96);
  height: calc(var(--w) * 0.77);
  transform: translateX(-50%);
  transform-origin: top;
}
.flap::before {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(#f3ecdf, #f1ebdb);
  clip-path: polygon(0 0, 100% 0, 50% 100%);
}

.inner {
  position: relative;
  min-height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  /* Leaves room for the seal, which sits on the flap */
  padding: calc(var(--w) * 0.19 + 62px) 16px 40px;
  text-align: center;
}
.seal {
  position: absolute;
  top: calc(var(--w) * 0.19);
  left: calc(50% - 23px);
  width: 46px;
  height: 46px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 30%, #d0a94f, #94702a);
  box-shadow: 0 3px 8px rgba(80, 60, 20, 0.35);
  color: #fffaf0;
  font: 16px/1 'Marcellus', var(--serif);
  letter-spacing: -0.02em;
}

.photos { position: relative; flex: none; width: var(--w); height: calc(var(--w) * 1.24); }
.photo {
  position: absolute;
  padding: 6px;
  background: #faf6ee;
  border-radius: 8px;
  box-shadow: 0 14px 40px rgba(40, 32, 20, 0.35);
}
.photo img { width: 100%; height: 100%; object-fit: cover; border: 1px solid rgba(120, 95, 50, 0.55); border-radius: 2px; }
.centre { inset: 0; z-index: 1; }
.left,
.right { top: 13%; width: 81%; height: 87%; }
.left { right: 95%; transform: rotate(-5deg); animation: fan-left 1s 0.25s cubic-bezier(0.2, 0.7, 0.2, 1) backwards; }
.right { left: 95%; transform: rotate(5deg); animation: fan-right 1s 0.25s cubic-bezier(0.2, 0.7, 0.2, 1) backwards; }
@keyframes fan-left { from { transform: translateX(95%) rotate(0); } }
@keyframes fan-right { from { transform: translateX(-95%) rotate(0); } }

.caps {
  margin: 44px 0 0;
  font-family: var(--serif);
  font-size: 12px;
  letter-spacing: 0.24em;
  text-transform: uppercase;
  color: #6b6455;
}
h1 {
  margin: 12px 0 0;
  font: 400 clamp(32px, 9vw, 56px)/1.15 'Marcellus', var(--serif);
}
.and { margin: 0 0.12em; font-style: italic; color: var(--gold); }
.rule { display: flex; align-items: center; gap: 14px; margin-top: 16px; }
.rule svg { width: 12px; height: 12px; fill: var(--gold); }
.rule::before,
.rule::after { content: ''; width: 70px; height: 1px; background: linear-gradient(90deg, transparent, var(--gold)); }
.rule::after { transform: scaleX(-1); }
.caps.date { margin-top: 16px; font-size: 14px; letter-spacing: 0.2em; }

button {
  flex: none;
  min-height: 46px;
  margin-top: 28px;
  padding: 0 34px;
  font: 13px/1 'Marcellus', var(--serif);
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: #2b2210;
  background: linear-gradient(#dcc07a, #d9b055);
  border: 1px solid #8a6a2c;
  border-radius: 2px;
  box-shadow: 0 8px 20px rgba(184, 146, 74, 0.35);
  cursor: pointer;
  transition: filter 0.2s;
}
button:hover { filter: brightness(1.06); }
button:focus-visible { outline: 2px solid #8a6a2c; outline-offset: 3px; }

/*
 * Opening, all timed from the click: the flap comes in front and folds up, the contents
 * fade, and the hearts (InvitationHearts) float up the empty page. As the last
 * hearts vanish, at 1.75s, the page slides up off the site, so there is no empty pause.
 * It must finish after the last heart does (its delay + 1.2s, so 2s).
 */
.revealing { pointer-events: none; }
.opening .paper { animation: slide-up 0.45s 1.75s cubic-bezier(0.6, 0, 0.3, 1) both; }
.opening .flap { z-index: 2; animation: fold-up 0.4s 0.12s ease-in both; }
.opening .inner { animation: contents-out 0.5s 0.4s ease both; }
@keyframes fold-up {
  from { transform: translateX(-50%) perspective(1200px) rotateX(0); }
  to { transform: translateX(-50%) perspective(1200px) rotateX(90deg); }
}
@keyframes contents-out {
  to { opacity: 0; transform: scale(0.97); }
}
@keyframes slide-up {
  to { transform: translateY(-100%); visibility: hidden; }
}

@media (max-height: 760px) {
  .caps { margin-top: 28px; }
  h1 { margin-top: 8px; }
  button { margin-top: 20px; }
}
@media (prefers-reduced-motion: reduce) {
  .left,
  .right { animation: none; }
  /* Simple fades in place of folding and sliding; the hearts always play */
  .opening .flap { z-index: auto; animation-name: fade-out; }
  .opening .inner { animation-name: fade-out; }
  .opening .paper { animation-name: fade-out; }
}
@keyframes fade-out {
  to { opacity: 0; visibility: hidden; }
}
</style>
