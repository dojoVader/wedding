<script setup>
// Short notes for guests. The Details page has the full wording, so keep the two in step.
// Icons are 24 × 24 line drawings.
const NOTES = [
  {
    title: 'Hashtags',
    icon: 'M4 9h16 M4 15h16 M10 3 8 21 M16 3l-2 18',
    lines: ['#foreverremade', '#adédiméjì'],
  },
  {
    title: 'Gifts',
    icon: 'M3 8h18v4H3z M5 12v9h14v-9 M12 8v13 M12 8c-1.5-4-6.5-5-6.5-2S9 8 12 8 M12 8c1.5-4 6.5-5 6.5-2S15 8 12 8',
    text: 'Your presence is the greatest gift. If you would like to give something, cash gifts are acceptable.',
  },
  {
    title: 'Children',
    icon: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M12 3c-2 1.5-1 4 1 3.5 M9 11.5v.01 M15 11.5v.01 M9 15c1.6 1.6 4.4 1.6 6 0',
    text: 'This event is adults-only. We appreciate your understanding.',
  },
  {
    title: 'Colours of the day',
    icon: 'M12 3a9 9 0 1 0 0 18c1.4 0 2-1 1.6-2.2-.6-1.8.4-3.3 2.4-3.3h2A3 3 0 0 0 21 12.400C21 7 17 3 12 3z M7.500 12v.01 M9.500 7.800v.01 M14.500 7.800v.01 M17 11v.01',
    colours: [
      { name: 'Olive Green', value: '#6f6c33' },
      { name: 'Champagne Gold', value: '#dcc48e' },
    ],
  },
]
</script>

<template>
  <section class="good-to-know" aria-labelledby="good-to-know-title">
    <p class="eyebrow">Before you come</p>
    <h2 id="good-to-know-title">Good to know</h2>
    <ul class="notes">
      <li v-for="n in NOTES" :key="n.title">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="n.icon" /></svg>
        <h3>{{ n.title }}</h3>
        <p v-if="n.text">{{ n.text }}</p>
        <p v-for="l in n.lines" :key="l">{{ l }}</p>
        <ul v-if="n.colours" class="colours">
          <li v-for="c in n.colours" :key="c.name"><span class="swatch" :style="{ background: c.value }" />{{ c.name }}</li>
        </ul>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.good-to-know { padding: 60px 24px 100px; text-align: center; font-family: var(--menu); color: var(--olive-deep); }
.eyebrow { margin: 0 0 18px; font-size: 13px; letter-spacing: 0.3em; margin-right: -0.3em; text-transform: uppercase; color: var(--olive-dark); }
h2 { margin: 0 0 56px; font-size: clamp(32px, 5vw, 46px); font-weight: 400; line-height: 1.15; color: var(--heading); }
ul { list-style: none; margin: 0; padding: 0; }
.notes { display: grid; grid-template-columns: repeat(4, 1fr); gap: 18px; max-width: 1000px; margin: 0 auto; }
.notes > li { padding: 26px 22px 30px; border: 1px solid rgba(111, 108, 51, 0.35); border-radius: 2px; }
svg { width: 24px; height: 24px; fill: none; stroke: var(--olive-dark); stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
h3 { margin: 10px 0 14px; font-size: 14px; font-weight: 400; letter-spacing: 0.12em; text-transform: uppercase; color: var(--olive-dark); }
.notes p { margin: 0; font-size: 17px; line-height: 1.6; text-wrap: pretty; }
.colours { display: flex; justify-content: center; gap: 20px; font-size: 14px; line-height: 1.4; }
.colours li { flex: 1; max-width: 120px; }
.swatch { display: block; width: 30px; height: 30px; margin: 4px auto 10px; border-radius: 50%; border: 1px solid rgba(0, 0, 0, 0.15); }

@media (max-width: 1000px) {
  .notes { grid-template-columns: 1fr 1fr; max-width: 640px; }
}
@media (max-width: 640px) {
  .good-to-know { padding: 40px 24px 70px; }
  h2 { margin-bottom: 36px; }
  .notes { grid-template-columns: 1fr; max-width: 420px; }
}
</style>
