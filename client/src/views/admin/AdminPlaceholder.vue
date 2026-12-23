<script setup>
defineProps({ title: String, text: String })
</script>

<template>
  <section class="page-body">
    <h1>{{ title }}</h1>
    <hr class="rule" />
    <p class="empty">{{ text }}</p>
  </section>
</template>

<style scoped>
.page-body { max-width: 888px; display: flex; flex-direction: column; gap: 24px; }
h1 { margin-bottom: 10px; }
</style>
