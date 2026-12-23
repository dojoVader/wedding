<template>
  <div class="flower-top" aria-hidden="true" />
</template>

<style scoped>
.flower-top {
  width: 100%;
  height: clamp(90px, 20.5vw, 275px);
  background: url('/images/flowers-top.png') left top / cover no-repeat;
}

/* Desktop: high-resolution banner at its natural proportions */
@media (min-width: 861px) {
  .flower-top {
    height: min(23.28vw, 119px);
    background-image: url('/images/top-2x.jpg');
    background-size: cover;
  }
}
</style>
