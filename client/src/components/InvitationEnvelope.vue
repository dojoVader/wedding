<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { img } from '../assets'
import InvitationBackdrop from './InvitationBackdrop.vue'
import InvitationHearts from './InvitationHearts.vue'

// The invitation shown over the site on someone's first visit (see App.vue).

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
      <InvitationBackdrop />
      <div class="inner">
        <img class="seal" :src="img('logo.png')" alt="" />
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
  --gold: #e0bd6a;
  position: absolute;
  inset: 0;
  overflow: hidden auto;
  background: #4f5a2c;
  color: #fbf8ec;
  outline: none;
}

.inner {
  position: relative;
  min-height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 32px 16px;
  text-align: center;
}
.seal {
  --size: min(170px, 40vw, 24vh);
  flex: none;
  box-sizing: border-box;
  width: var(--size);
  height: var(--size);
  padding: calc(var(--size) * 0.12);
  object-fit: contain;
  border-radius: 50%;
  background: radial-gradient(circle, #fff 55%, #f6f1e4);
  box-shadow: 0 4px 14px rgba(20, 25, 5, 0.35);
}

.caps {
  margin: 44px 0 0;
  font-family: var(--menu);
  font-size: 12px;
  line-height: 1.5;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: #e9e2c6;
}
h1 {
  margin: 12px 0 0;
  font: 400 clamp(25px, 7.6vw, 48px)/1.2 var(--menu);
}
.and { color: var(--gold); }
.rule { display: flex; align-items: center; gap: 14px; margin-top: 16px; }
.rule svg { width: 12px; height: 12px; fill: var(--gold); }
.rule::before,
.rule::after { content: ''; width: 70px; height: 1px; background: linear-gradient(90deg, transparent, var(--gold)); }
.rule::after { transform: scaleX(-1); }
.caps.date { margin-top: 16px; font-size: 14px; letter-spacing: 0.1em; }

button {
  flex: none;
  min-height: 46px;
  margin-top: 28px;
  padding: 0 34px;
  font: 14px/1 var(--menu);
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: #2b2210;
  background: linear-gradient(#dcc07a, #d9b055);
  border: 1px solid #8a6a2c;
  border-radius: 2px;
  box-shadow: 0 8px 20px rgba(20, 25, 5, 0.35);
  cursor: pointer;
  transition: filter 0.2s;
}
button:focus-visible { outline: 2px solid #fbf8ec; outline-offset: 3px; }

/*
 * Opening, all timed from the click: the contents fade, and the hearts (InvitationHearts)
 * float up in their place. As the last hearts vanish, at 1.75s, the page slides up off the site, so there is no empty pause.
 * It must finish after the last heart does (its delay + 1.2s, so 2s).
 */
.revealing { pointer-events: none; }
.opening .paper { animation: slide-up 0.45s 1.75s cubic-bezier(0.6, 0, 0.3, 1) both; }
.opening .inner { animation: contents-out 0.5s 0.4s ease both; }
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
  /* Simple fades in place of shrinking and sliding; the hearts always play */
  .opening .inner { animation-name: fade-out; }
  .opening .paper { animation-name: fade-out; }
}
@keyframes fade-out {
  to { opacity: 0; visibility: hidden; }
}
</style>
