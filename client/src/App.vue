<script setup>
import SiteNav from './components/SiteNav.vue'
import SiteFooter from './components/SiteFooter.vue'
import FlowerTop from './components/FlowerTop.vue'
import FlowerBottom from './components/FlowerBottom.vue'
import AudioPlayer from './components/AudioPlayer.vue'
import playlist from './playlist'
</script>

<template>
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
</template>
