<script setup>
import { useRoute } from 'vue-router'
import { rescroll } from '../router'
import { img } from '../assets'
import CountDown from '../components/CountDown.vue'
import VenueMap from '../components/VenueMap.vue'
import AsoebiSection from '../components/AsoebiSection.vue'
import GoodToKnow from '../components/GoodToKnow.vue'
import RsvpSection from '../components/RsvpSection.vue'
import GuestPhotos from '../components/GuestPhotos.vue'

// The RSVP page is this one scrolled down to its form, so if it is already open (the
// guest scrolled back up), the link alone wouldn't move.
const route = useRoute()
function toRsvp() {
  if (route.path === '/rsvp') rescroll(route)
}
</script>

<template>
  <div>
    <section class="hero painted">
      <div class="frame">
        <div class="invite reveal">
          <p class="families">
            The Families of
            <strong>Late Mr Adewale Adesanya &amp; Mrs Olubunmi Adesanya</strong>
            <span class="and">and</span>
            <strong><span class="together">Late Major Aderemi Okeowo/</span><span class="together">Dr Robert and Mrs Oluseyi Iziengbeaya</span></strong>
          </p>
          <p class="request">Cordially request the pleasure of your presence at the wedding ceremony of their children</p>
          <h1 class="names">
            <span class="name">Adeyinka Adesanya</span>
            <span class="and">&amp;</span>
            <span class="name">Aderemi Okeowo</span>
          </h1>
          <RouterLink to="/rsvp" class="rsvp-button button-link button-clear" @click="toRsvp">RSVP to our wedding</RouterLink>
          <p class="scroll-hint">Scroll on to begin</p>
        </div>
      </div>
    </section>

    <CountDown />

    <section class="welcome page">
      <div class="welcome-inner">
        <div class="letter">
          <h2 class="display">
            Family <span class="">& </span>  Friends
          </h2>
          <p class="greeting">Ẹ káàbọ̀!</p>
          <p>We just want to say thank you to God first, because we truly wouldn’t be here without Him. With so much joy in our hearts, we’re inviting you to celebrate with us as the Adesanya and Okeowo families become one.</p>
          <p>This marriage isn’t just about the two of us, it’s about our families coming together too, and we feel so blessed to have the people we love most walking this journey with us.</p>
          <p>We’ve made this website to keep everything in one place as we count down to the big day, so you can easily find all the details you need.</p>
          <p>Thank you for your love, your prayers, and for always supporting us.</p>
          <p>We honestly can’t wait to eat, dance, and celebrate properly with you all!</p>
          <p>With love,</p>

          <p class=" signature">Adeyinka Adesanya &amp; Aderemi Okeowo</p>
        </div>
      </div>
    </section>

    <VenueMap />
    <AsoebiSection />
    <GoodToKnow />
    <RsvpSection />
    <GuestPhotos />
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
  font-family: var(--menu);
  font-size: clamp(15px, 1.6vw, 20px);
  letter-spacing: 0.06em;
  text-transform: uppercase;
}
.families strong { display: block; margin-top: 8px; font-size: 1.15em; font-weight: 400; }
/* On phones, starts a new line after the slash rather than in the middle of a name */
.families .together { display: inline-block; }
.families .and { display: block; margin-top: 8px; font-size: 0.85em; color: #d9b055; }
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
.names .name { font-family: var(--menu); color: #ecd9a8; font-size: clamp(30px, 5.6vw, 48px); line-height: 1.15; }
.names .and {
  font-family: var(--menu);
  text-transform: uppercase;
  letter-spacing: 0.1em;
  font-size: clamp(16px, 1.8vw, 24px);
  margin: 10px 0;
  color: #d9b055;
}
.rsvp-button {
  display: inline-block;
  margin-top: 44px;
  padding: 18px 40px;
  border: 1px solid #d9b055;
  border-radius: 2px;
  font-family: var(--menu);
  font-size: clamp(15px, 1.5vw, 18px);
  line-height: 1.3;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  text-decoration: none;
  color: var(--cream);
}
.rsvp-button:focus-visible { outline: 2px solid var(--cream); outline-offset: 4px; }
.scroll-hint {
  margin: 24px 0 0;
  font-family: var(--menu);
  font-size: 13px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: #d9c48a;
}
@media (max-width: 480px) { .rsvp-button { padding: 17px 22px; letter-spacing: 0.1em; } }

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

.letter h2 { font-family: var(--menu); font-size: 40px; line-height: 1.1; margin-bottom: 30px; }
.and-script { text-transform: none; font-size: 30px; margin-left: 4px; }
.letter p:not(.script) { margin: 0 0 16px; max-width: 100%; font-size: 20px; font-family: var(--menu); line-height: 1.65; }
/* TT2020 has no Ẹ or ọ, so the greeting is all in the serif font */
.letter .greeting:not(.script) { font-family: var(--serif); font-size: 28px; line-height: 1.3; }
.signature { font-size: 22px !important; margin-top: 8px !important; text-wrap: balance; }

@media (max-width: 760px) {
  .welcome { min-height: auto; }
  .welcome-inner { grid-template-columns: 1fr; gap: 40px; justify-items: center; }
  .photo { width: min(330px, 100%); }
  .letter p:not(.script) { font-size: 17px; }
}
</style>
