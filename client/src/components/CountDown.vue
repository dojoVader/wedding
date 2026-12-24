<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'

// The ceremony: 25th March 2027 at 1PM, Lagos time (as on the Wedding Schedule page).
const WEDDING = new Date('2027-03-25T13:00:00+01:00').getTime()

const now = ref(Date.now())
const left = computed(() => Math.max(0, Math.floor((WEDDING - now.value) / 1000)))
const pad = (n, size = 2) => String(n).padStart(size, '0')
const days = computed(() => Math.floor(left.value / 86400))
const parts = computed(() => [
  { label: 'Days', value: pad(days.value, 3) },
  { label: 'Hours', value: pad(Math.floor(left.value / 3600) % 24) },
  { label: 'Minutes', value: pad(Math.floor(left.value / 60) % 60) },
  { label: 'Seconds', value: pad(left.value % 60) },
])

// Read from the clock each time, so it stays right after the tab has been asleep.
let timer
onMounted(() => { timer = setInterval(() => { now.value = Date.now() }, 1000) })
onBeforeUnmount(() => clearInterval(timer))
</script>

<template>
  <section class="countdown" aria-label="Countdown to the wedding">
    <p v-if="!left" class="arrived">The day is here!</p>
    <!-- Screen readers get the days only, not a new number every second -->
    <div v-else class="parts" role="img" :aria-label="`${days} days to go`">
      <div v-for="p in parts" :key="p.label" class="part">
        <span class="value">{{ p.value }}</span>
        <span class="label">{{ p.label }}</span>
      </div>
    </div>
  </section>
</template>

<style scoped>
.countdown {
  display: flex;
  justify-content: center;
  padding: 64px 16px;
  background: var(--olive-dark);
  font-family: 'Marcellus', var(--serif);
}
/* Equal columns, so nothing moves as the digits change */
.parts { display: grid; grid-template-columns: repeat(4, 1fr); width: min(900px, 100%); }
.part { position: relative; display: flex; flex-direction: column; align-items: center; gap: 14px; }
.part + .part::before {
  content: '';
  position: absolute;
  top: calc(50% - 2px);
  left: -2px;
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: var(--cream);
  opacity: 0.5;
}
.value { font-size: clamp(34px, 9.5vw, 68px); line-height: 1; color: var(--cream); }
.label { font-size: clamp(10px, 2.6vw, 12px); letter-spacing: 0.2em; margin-right: -0.2em; text-transform: uppercase; color: var(--cream); }
.arrived { margin: 0; font-size: clamp(34px, 6vw, 56px); line-height: 1.2; text-align: center; color: var(--cream); }

@media (max-width: 540px) {
  .countdown { padding: 44px 12px; }
  .label { letter-spacing: 0.12em; margin-right: -0.12em; }
}
</style>
