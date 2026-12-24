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
        <div class="names reveal">
          <span class="script">Adeyinka</span>
          <span class="and">&</span>
          <span class="script"> Aderemi</span>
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
  background: linear-gradient(var(--cream), #c1baba);
}
.names {
  display: flex;
  flex-direction: column;
  align-items: center;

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
.names .script { color: var(--wedding); font-size: clamp(64px, 10vw, 130px); line-height: 1.1; }
.names .and {
  font-family: var(--display);
  text-transform: uppercase;
  letter-spacing: 0.1em;
  font-size: clamp(16px, 1.8vw, 24px);
  margin: 10px 0 0;
}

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
