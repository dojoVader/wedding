<script setup>
import { img } from '../assets'

// A Yoruba traditional engagement, from the families meeting to the send-off.
const events = [
  { time: '11AM', label: 'families meet', icon: 'kola.svg' },
  { time: '12PM', label: 'groom’s entrance', icon: 'groom.svg' },
  { time: '1PM', label: 'bride’s entrance', icon: 'bride.svg' },
  { time: '1:30PM', label: 'proposal & letter', icon: 'letter.svg' },
  { time: '2:30PM', label: 'owambe party', icon: 'drum.svg' },
  { time: '12AM', label: 'safe journey', icon: 'danfo.svg' },
]
</script>

<template>
  <section class="page">
    <h1 class="display title reveal">The Day</h1>
    <p class="where">Marcellina's Place<br />36 Isaac John Street, Ikeja GRA, Lagos<br />27th March 2027</p>
    <ol class="timeline">
      <li v-for="(e, i) in events" :key="e.label" class="reveal" :style="{ animationDelay: `${0.1 * i}s` }">
        <img :src="img(`icons/engagement/${e.icon}`)" alt="" />
        <span class="time">{{ e.time }}</span>
        <span class="label">{{ e.label }}</span>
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
.timeline img { height: 116px; width: 116px; object-fit: contain; }
.time { font-family: var(--menu); color: var(--heading); font-size: 20px; margin-top: 14px; }
.label { margin-top: 6px; font-family: var(--menu); color: var(--heading); font-size: 15px; line-height: 1.3; white-space: nowrap; }

@media (max-width: 1100px) {
  .timeline { grid-template-columns: repeat(3, 150px); row-gap: 48px; }
}
@media (max-width: 540px) {
  .timeline { grid-template-columns: repeat(2, 140px); }
  .where { font-size: 14px; }
}
</style>
