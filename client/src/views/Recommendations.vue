<script setup>
import { img } from '../assets'

const places = [
  {
    name: 'Broadway',
    text: [
      'Take a walk up to Broadway Tower for panoramic views across the Cotswolds countryside.',
      'Wander through Broadway Village itself, often called the “Jewel of the Cotswolds”, filled with beautiful honey-coloured stone buildings, independent shops, and cafés.',
    ],
  },
  {
    name: 'Snowshill Manor',
    text: ['Visit Snowshill Manor and Garden, a unique National Trust property with fascinating collections and lovely gardens.'],
  },
  {
    name: 'Chipping Campden',
    text: ['Explore nearby Chipping Campden, a charming market town with historic architecture and a lovely high street.'],
  },
  {
    name: 'Stow-on-the-Wold',
    text: [
      'Head to Stow-on-the-Wold for antique shops, cosy corners, and one of the most picturesque village squares in the area. If you enjoy a scenic drive, simply exploring the surrounding Cotswold villages is one of the best ways to spend an afternoon.',
    ],
  },
]
const photos = ['broadway.jpg', 'snowshill.jpg', 'campden.jpg']
</script>

<template>
  <section class="page">
    <h1 class="script title reveal">Local<br />Recommendations</h1>

    <div class="photos">
      <img v-for="(p, i) in photos" :key="p" :src="img(p)" alt="" class="reveal" :style="{ animationDelay: `${0.12 * i}s` }" />
    </div>

    <article v-for="p in places" :key="p.name" class="place">
      <h2 class="script">{{ p.name }}</h2>
      <p v-for="(t, i) in p.text" :key="i">{{ t }}</p>
    </article>
  </section>
</template>

<style scoped>
.title { font-size: clamp(56px, 6vw, 76px); line-height: 0.8; text-align: center; margin: 0 0 40px; }
.photos {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 24px;
  width: min(850px, 100%);
  margin-bottom: 40px;
}
.photos img { width: 100%; aspect-ratio: 9 / 10; object-fit: cover; }
.place { text-align: center; max-width: 600px; margin-top: 30px; }
.place h2 { font-size: 44px; margin: 0 0 6px; }
.place p { font-size: 16px; color: #8a8770; margin: 0 0 16px; line-height: 1.25; }
@media (max-width: 640px) { .photos { grid-template-columns: 1fr; max-width: 340px; } }
</style>
