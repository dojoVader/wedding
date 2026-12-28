<script setup>
import { img } from '../assets'
import CountDown from '../components/CountDown.vue'
import VenueMap from '../components/VenueMap.vue'
import AsoebiSection from '../components/AsoebiSection.vue'
import RsvpSection from '../components/RsvpSection.vue'
</script>

<template>
  <div>
    <section class="hero painted">
      <div class="frame">
        <div class="invite reveal">
          <p class="families">
            The Families of
            <strong>Adewale Adesanya &amp; Aderemi Okeowo</strong>
          </p>
          <p class="request">Cordially request the pleasure of your presence at the wedding ceremony of their children</p>
          <h1 class="names">
            <span class="script">Adeyinka Adesanya</span>
            <span class="and">&amp;</span>
            <span class="script">Okeowo Aderemi</span>
          </h1>
          <dl class="attire">
            <div><dt>Colour</dt><dd>Olive Green / Champagne Gold</dd></div>

          </dl>
        </div>
      </div>
    </section>

    <CountDown />

    <section class="welcome page">
      <div class="welcome-inner">
        <div class="letter">
          <h2 class="display">
            Family<span class="script and-script">and</span><br />Friends
          </h2>
          <p>Ẹ káàbọ̀! With hearts full of gratitude to God, we joyfully invite you to celebrate our union, as the Adesanya and Okeowo families come together as one.</p>
          <p>A marriage is not only the joining of two hearts but of two families, and we are truly blessed to have you, our loved ones, share in this journey with us.</p>
          <p>As we count down to our big day,<br />we’ve created this website to keep you updated on all the details.</p>
          <p>Thank you for your love, prayers and support.</p>
          <p>We can’t wait to dance, feast and celebrate with you!</p>
          <p>with love,</p>
          <br><br>
          <p class="script signature">Adeyinka Adesanya &amp; Aderemi Okeowo</p>
        </div>
      </div>
    </section>

    <VenueMap />
    <AsoebiSection />
    <RsvpSection />
  </div>
</template>

<style scoped>
.hero {
  min-height: calc(100vh - var(--nav-h));
  display: flex;
  align-items: center;
  justify-content: center;
  /* Dark olive behind the painting, so the light text is readable before it loads */
  background: linear-gradient(rgba(44, 44, 22, 0.8), rgba(36, 32, 18, 0.86)), url('/images/garden-painting.jpg') center / cover #2c2c16;
}
.invite { padding: 48px 20px; text-align: center; text-wrap: balance; }
.families,
.request { margin: 0 auto; color: var(--cream); }
.families {
  font-family: var(--display);
  font-size: clamp(16px, 1.8vw, 22px);
  letter-spacing: 0.1em;
  text-transform: uppercase;
}
.families strong { display: block; margin-top: 8px; font-size: 1.25em; font-weight: 400; }
.request { max-width: 30em; margin-top: 24px; font-family: var(--menu); font-size: clamp(16px, 1.5vw, 20px); }
.names {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin: 32px 0 0;
  font-weight: 400;
}
/* Desktop: give the names and player room in the hero */
@media (min-width: 861px) {
  .frame {
    width: min(940px, 88vw);
    min-height: 600px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
  }
}
.names .script { color: #ecd9a8; font-size: clamp(40px, 9vw, 75px); line-height: 1.1; }
.names .and {
  font-family: var(--display);
  text-transform: uppercase;
  letter-spacing: 0.1em;
  font-size: clamp(16px, 1.8vw, 24px);
  margin: 10px 0 0;
  color: #d9b055;
}
.attire { display: flex; flex-wrap: wrap; justify-content: center; gap: 20px 56px; margin: 40px 0 0; font-family: var(--display); }
.attire dt { font-size: 14px; letter-spacing: 0.16em; text-transform: uppercase; color: #d9b055; }
.attire dd { margin: 6px 0 0; font-size: clamp(20px, 2vw, 26px); color: var(--cream); }

.welcome { min-height: 120vh; }
.welcome-inner {
  display: grid;
  gap: 76px;
  align-items: start;
  max-width: 860px;
  width: 100%;
}
.photo {
  margin: 0;
  border: 8px solid var(--olive-dark);
  aspect-ratio: 330 / 390;
  overflow: hidden;
}
.photo img { width: 100%; height: 100%; object-fit: cover; object-position: center 30%; }

.letter h2 { font-size: 44px; margin-bottom: 30px; }
.and-script { text-transform: none; font-size: 30px; margin-left: 4px; }
.letter p:not(.script) { margin: 0 0 16px; max-width: 100%; font-size: 21px; font-family: var(--menu); line-height: 1.15; }
.signature { font-size: 26px !important; margin-top: 8px !important; }

@media (max-width: 760px) {
  .welcome { min-height: auto; }
  .welcome-inner { grid-template-columns: 1fr; gap: 40px; justify-items: center; }
  .photo { width: min(330px, 100%); }
}
</style>
