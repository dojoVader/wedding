<script setup>
import { img } from '../assets'

const events = [
  { time: '1PM', label: 'ceremony', icon: 'rings.svg' },
  { time: '2PM', label: 'drinks', icon: 'drinks.svg' },
  { time: '4PM', label: 'cake cutting', icon: 'cake.svg' },
  { time: '7PM', label: 'dinner', icon: 'dinner.svg' },
  { time: '8PM', label: 'party', icon: 'party.svg' },
  { time: '12AM', label: 'hometime', icon: 'car.svg' },
]
</script>

<template>
  <section class="page">
    <h1 class="display title reveal">The Day</h1>
    <p class="where">Marcellina's Place<br />36 Isaac John Street, Ikeja GRA, Lagos<br />27th March 2027</p>
    <ol class="timeline">
      <li v-for="(e, i) in events" :key="e.label" class="reveal" :style="{ animationDelay: `${0.1 * i}s` }">
        <img :src="img(`icons/${e.icon}`)" alt="" />
        <span class="time">{{ e.time }}</span>
        <span class="script label">{{ e.label }}</span>
      </li>
    </ol>
  </section>
</template>

<style scoped>
.title { font-size: clamp(64px, 7vw, 96px); }
.where {
  font-family: var(--menu);
  text-transform: uppercase;
  color: var(--heading);
  text-align: center;
  font-size: 17px;
  line-height: 1.7;
  margin: 26px 0 70px;
}
.timeline {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(6, 150px);
  gap: 30px;
}
.timeline li { display: flex; flex-direction: column; align-items: center; }
.timeline img { height: 104px; width: 104px; object-fit: contain; filter: sepia(1) saturate(1.6) hue-rotate(15deg) brightness(0.55); }
.time { font-family: var(--menu); color: var(--heading); font-size: 20px; margin-top: 14px; }
.label { font-size: 26px; line-height: 1; white-space: nowrap; }

@media (max-width: 1100px) {
  .timeline { grid-template-columns: repeat(3, 150px); row-gap: 48px; }
}
@media (max-width: 540px) {
  .timeline { grid-template-columns: repeat(2, 140px); }
  .where { font-size: 14px; }
}
</style>
