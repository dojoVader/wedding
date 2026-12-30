<script setup>
import { ref, computed } from 'vue'
import { useRoute } from 'vue-router'
import SiteNav from './components/SiteNav.vue'
import SiteFooter from './components/SiteFooter.vue'
import FlowerTop from './components/FlowerTop.vue'
import FlowerBottom from './components/FlowerBottom.vue'
import AudioPlayer from './components/AudioPlayer.vue'
import InvitationEnvelope from './components/InvitationEnvelope.vue'
import playlist from './playlist'
import { invitationOpened, rememberInvitation } from './invitation'

// First-time visitors see the invitation over the site, whichever page they came to.
const route = useRoute()
const opened = ref(invitationOpened())
const covered = ref(true) // until the hearts have faded and the site is shown
// The first page isn't known yet on the first render, so look at the address itself.
const isAdmin = computed(() => (route.matched.length ? route.meta.admin : /^\/admin(\/|$)/.test(location.pathname)))
const showInvitation = computed(() => !opened.value && !isAdmin.value)
</script>

<template>
  <InvitationEnvelope v-if="showInvitation" @open="rememberInvitation" @reveal="covered = false" @done="opened = true" />
  <!-- Loads behind the invitation, out of reach until it is revealed -->
  <div :inert="showInvitation && covered">
    <!-- The admin area has its own layout, without the public site's header, flowers and music -->
    <template v-if="!$route.meta.admin">
      <FlowerTop />
      <SiteNav />
    </template>
    <main>
      <RouterView v-slot="{ Component, route }">
        <Transition name="fade" mode="out-in">
          <!-- Routes that show the same page (Home and RSVP, the Aso Ebi pages) share a key, so switching between them doesn't reload it -->
          <component :is="Component" :key="route.meta.admin ? 'admin' : route.meta.page || route.path" />
        </Transition>
      </RouterView>
    </main>
    <SiteFooter v-if="$route.path === '/'" />
    <template v-if="!$route.meta.admin">
      <FlowerBottom />
      <!-- Outside the pages, so the music keeps playing while visitors move between them -->
      <AudioPlayer class="reveal" :autoplay="true" :tracks="playlist" />
    </template>
  </div>
</template>
