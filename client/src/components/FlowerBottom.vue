<template>
  <div class="flower-bottom" aria-hidden="true" />
</template>

<style scoped>
.flower-bottom {
  width: 100%;
  height: clamp(80px, 15.8vw, 212px);
  background: url('/images/flowers-bottom.png') right bottom / cover no-repeat;
}

/* Desktop: high-resolution banner at its natural proportions */
@media (min-width: 861px) {
  .flower-bottom {
    height: min(13.2vw, 119px);
    background-image: url('/images/bottom-2xjpg.jpg');
    background-size: cover;
  }
}
</style>
