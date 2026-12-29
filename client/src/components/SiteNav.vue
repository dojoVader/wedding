<script setup>
import { ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { useRoute } from 'vue-router'
import { routes, rescroll } from '../router'

const open = ref(false)
const route = useRoute()

// On phones the closed menu is off-screen, so keep its links out of keyboard focus.
const mq = window.matchMedia('(max-width: 860px)')
const isMobile = ref(mq.matches)
const onMq = (e) => { isMobile.value = e.matches; if (!e.matches) open.value = false }

watch(() => route.path, () => { open.value = false })
// Tapping the page already open doesn't change the route, so close the menu here too.
function onLinkClick(r) {
  if (r.path !== route.path) return
  open.value = false
  rescroll(route)
}
// Stop the page behind the open menu from scrolling.
watch(open, (v) => { document.body.style.overflow = v ? 'hidden' : '' })

const onKey = (e) => { if (e.key === 'Escape') open.value = false }
onMounted(() => {
  window.addEventListener('keydown', onKey)
  mq.addEventListener('change', onMq)
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  mq.removeEventListener('change', onMq)
  document.body.style.overflow = ''
})
</script>

<template>
  <header class="nav">
    <button
      class="toggle"
      :class="{ open }"
      :aria-expanded="open"
      aria-controls="site-menu"
      :aria-label="open ? 'Close menu' : 'Open menu'"
      @click="open = !open"
    >
      <span /><span /><span />
    </button>
    <div class="backdrop" :class="{ open }" @click="open = false" />
    <nav id="site-menu" :class="{ open }" :inert="isMobile && !open">
      <RouterLink
        v-for="r in routes"
        :key="r.path"
        :to="r.path"
        @click="onLinkClick(r)"
      >{{ r.name }}</RouterLink>
    </nav>
  </header>
</template>

<style scoped>
.nav {
  position: sticky;
  top: 0;
  z-index: 50;
  height: var(--nav-h);
  background: var(--cream);
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding: 0 16px;
}
nav { display: flex; gap: 24px; }
nav a {
  font-family: var(--menu);
  font-size: 18px;
  color: #8a8770;
  /* A light bold: TT2020 has one weight, and the browser's own bold is too heavy */
  -webkit-text-stroke: 0.4px currentColor;
  text-decoration: none;
  transition: color 0.2s;
}
nav a:hover,
nav a.router-link-exact-active { color: #33321f; }

.toggle,
.backdrop { display: none; }

@media (max-width: 860px) {
  /* On phones there is no header bar: the menu button sits on the flower banner */
  .nav {
    position: static;
    height: 0;
    padding: 0;
  }
  .toggle {
    display: block;
    position: fixed;
    top: 14px;
    right: 14px;
    z-index: 102;
    width: 42px;
    height: 42px;
    padding: 0 10px;
    background: rgba(244, 241, 232, 0.85);
    border: 0;
    border-radius: 50%;
    box-shadow: 0 2px 10px rgba(89, 64, 43, 0.12);
    cursor: pointer;
  }
  .toggle span {
    display: block;
    width: 22px;
    height: 1.5px;
    margin: 5px 0;
    background: var(--olive-deep);
    transition: transform 0.3s ease-in-out, opacity 0.3s ease-in-out;
  }
  /* Hamburger turns into a cross while the menu is open */
  .toggle.open span:nth-child(1) { transform: translateY(6.5px) rotate(45deg); }
  .toggle.open span:nth-child(2) { opacity: 0; }
  .toggle.open span:nth-child(3) { transform: translateY(-6.5px) rotate(-45deg); }

  /* Panel is always visible: it is hidden only by sitting off-screen at right: -220px,
     and slides out to right: 0 over 0.3s; it fades out as it slides back */
  .backdrop {
    display: block;
    position: fixed;
    inset: 0;
    z-index: 100;
    background: rgba(36, 44, 61, 0.4);
    opacity: 0;
    visibility: hidden;
    transition: opacity 0.3s ease-in-out, visibility 0s linear 0.3s;
  }
  .backdrop.open {
    opacity: 1;
    visibility: visible;
    transition: opacity 0.3s ease-in-out, visibility 0s;
  }

  nav {
    position: fixed;
    top: 0;
    right: -220px;
    z-index: 101;
    width: 220px;
    height: 100%;
    height: 100dvh;
    flex-direction: column;
    justify-content: flex-start;
    gap: 0;
    padding: 56px 24px 40px 28px;
    background: var(--cream);
    overflow-y: auto;
    opacity: 0;
    /* Closing: slides back and fades out together */
    transition: right 0.3s ease-in-out, opacity 0.3s ease-in-out;
  }
  nav.open {
    right: 0;
    opacity: 1;
    /* Opening: fully visible at once, fast slide out */
    transition: right 0.3s ease-in-out, opacity 0s;
  }

  nav a {
    padding: 17px 0;
    font-size: 15px;
    text-align: left;
    white-space: nowrap;
  }
}

</style>
