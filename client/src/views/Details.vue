<script setup>
import { VENUE, ADDRESS, directionsUrl } from '../venue'
</script>

<template>
  <section class="page">
    <h1 class="title reveal">
      <span class="script">The</span>
      <span class="display">Details</span>
    </h1>

    <div class="block">
      <h2 class="subhead">Children</h2>
      <p>This event is adults-only. <br />We appreciate your understanding.</p>
    </div>

    <div class="block">
      <h2 class="subhead">Gifts</h2>
      <p>
        Your presence at our wedding is the greatest gift we could receive, but if you would<br />
        like to contribute to our honeymoon fund, we have set up a gift registry <a href="#">here</a>.
      </p>
    </div>

    <div class="block">
      <h2 class="subhead">Directions to venue</h2>
      <p>
        {{ VENUE }}
        <span class="address">{{ ADDRESS }}</span>
      </p>
      <p>The venue is beside the Radisson Blu Hotel, Ikeja.</p>
      <p>
        From Murtala Muhammed International Airport (about 11 km): take Airport Road to the<br />
        Oshodi–Oworonshoki Expressway, then Ikorodu Road and Mobolaji Bank Anthony Way.<br />
        Turn into Sobo Arobiodu Street, then Isaac John Street.
      </p>
      <p><a class="map-link" :href="directionsUrl" target="_blank" rel="noopener">Get directions on Google Maps</a></p>
      <p>Parking is available at the venue.</p>
    </div>

    <div class="block">
      <h2 class="subhead">Dress code</h2>
      <p>
        We kindly ask guests to wear traditional attire.<br />
        The colours of the day are Olive Green and Champagne Gold.
      </p>
    </div>
  </section>
</template>

<style scoped>
.title { margin: 0 0 30px; display: flex; flex-direction: column; align-items: center; }
.title .script { font-size: 64px; line-height: 0.6; margin-left: 0px; }
.title .display { font-size: clamp(26px, 6vw, 80px); }
.block { text-align: center; margin-top: 34px; }
.block .subhead { font-size: 19px; margin-bottom: 24px; }
.block p { font-size: 21px; line-height: 1.25; margin: 0 0 24px; }
.block p:last-child { margin-bottom: 0; }
.block a[href='#'],
.block .map-link { text-decoration: underline; }
.address { display: block; }
@media (max-width: 700px) { .block br { display: none; } .block p { font-size: 19px; } }
</style>
