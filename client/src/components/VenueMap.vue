<script setup>
const VENUE = "Marcellina's Place"
const ADDRESS = '36 Isaac John Street, Ikeja GRA, Lagos'
const DATE = '25th March 2027'

const place = encodeURIComponent(`${VENUE}, ${ADDRESS}`)
// Google's embeddable map; it needs no API key.
const mapUrl = `https://www.google.com/maps?q=${place}&z=16&output=embed`
const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${place}`
</script>

<template>
  <section class="venue" aria-labelledby="venue-title">
    <div class="card">
      <iframe class="map" :src="mapUrl" :title="`Map showing ${VENUE}`" loading="lazy" allowfullscreen />
      <div class="details">
        <p class="eyebrow">The venue</p>
        <h2 id="venue-title" class="display">{{ VENUE }}</h2>
        <p class="address">{{ ADDRESS }}</p>
        <p class="date">{{ DATE }}</p>
        <a class="directions" :href="directionsUrl" target="_blank" rel="noopener">Get directions</a>
      </div>
    </div>
  </section>
</template>

<style scoped>
.venue {
  display: flex;
  justify-content: center;
  padding: 5% 24px;
  background: var(--olive-dark);
}
/* Same card as the RSVP form below it */
.card {
  width: min(1000px, 100%);
  display: grid;
  grid-template-columns: 1.1fr 1fr;
  background: #fbf8f1;
  border-radius: 7px;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.12);
  overflow: hidden;
}
.map { display: block; width: 100%; height: 100%; min-height: 440px; border: 0; background: #e8e4d6; }
.details {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  padding: 56px;
  font-family: var(--menu);
}
.eyebrow {
  margin: 0 0 24px;
  font-size: 13px;
  letter-spacing: 0.3em;
  text-transform: uppercase;
  color: var(--olive-dark);
}
h2 { font-size: clamp(34px, 4vw, 46px); margin-bottom: 24px; }
.address,
.date { margin: 0 0 8px; font-size: 19px; line-height: 1.5; }
.directions {
  display: inline-flex;
  align-items: center;
  min-height: 48px;
  margin-top: 24px;
  padding: 0 26px;
  font-size: 14px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  text-decoration: none;
  color: #fffdf7;
  background: var(--olive-dark);
  border-radius: 2px;
  transition: background 0.2s;
}
.directions:hover { background: var(--olive-deep); }
.directions:focus-visible { outline: 2px solid var(--olive-dark); outline-offset: 3px; }

@media (max-width: 760px) {
  .card { grid-template-columns: 1fr; }
  .map { min-height: 0; height: 320px; }
  .details { padding: 36px 26px 40px; }
}
</style>
