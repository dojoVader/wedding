<script setup>
const hotels = [
  { name: 'Hotel One', url: '#' },
  { name: 'Hotel Two', url: '#' },
  { name: 'Hotel Three', url: '#' },
]
const others = [
  ['The Willowmere Hotel', 'Bourton-on-the-Water, Gloucestershire'],
  ['The Hawthorn House', 'Chipping Campden, Gloucestershire'],
  ['The Rosewood Estate', 'Stow-on-the-Wold, Gloucestershire'],
]
</script>

<template>
  <section class="page">
    <h1 class="display title reveal">Hotels</h1>
    <p class="intro">
      We’ve put together a few of our favourite places to stay near the venue,<br />
      perfect for making a weekend of it.
    </p>

    <div class="cards">
      <article v-for="(h, i) in hotels" :key="h.name" class="card reveal" :style="{ animationDelay: `${0.12 * i}s` }">
        <h2>{{ h.name }}</h2>
        <p>Hotel location and any key details about the hotel that might be useful.</p>
        <a :href="h.url" class="script">Book here</a>
      </article>
    </div>

    <h2 class="subhead others-title">Other recommendations</h2>
    <ul class="others">
      <li v-for="[name, place] in others" :key="name">{{ name }} | {{ place }}</li>
    </ul>
  </section>
</template>

<style scoped>
.title { font-size: clamp(64px, 7vw, 96px); }
.intro { text-align: center; font-size: 22px; margin: 26px 0 46px; }
.cards {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 24px;
  width: min(950px, 100%);
}
.card {
  background: var(--olive);
  border: 1px solid #5f5c2c;
  color: var(--cream);
  text-align: center;
  padding: 44px 34px 34px;
  min-height: 360px;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.card h2 { font-family: var(--display); font-weight: 400; text-transform: uppercase; font-size: 22px; margin: 0 0 22px; }
.card p { font-size: 16px; line-height: 1.3; margin: 0 0 auto; max-width: 190px; }
.card a { color: var(--cream); text-decoration: none; font-size: 30px; margin-top: 30px; }
.card a:hover { text-decoration: underline; }
.others-title { margin-top: 90px; font-size: 24px; }
.others { list-style: none; padding: 0; margin: 10px 0 0; text-align: center; }
.others li { font-family: var(--display); font-size: 22px; color: var(--heading); margin-bottom: 30px; }

@media (max-width: 800px) {
  .cards { grid-template-columns: 1fr; max-width: 340px; }
  .card { min-height: 0; }
  .intro br { display: none; }
}
</style>
