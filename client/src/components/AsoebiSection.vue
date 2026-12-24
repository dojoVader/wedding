<script setup>
const CATEGORIES = [
  { label: 'General', to: '/aso-ebi' },
  { label: 'Groomsmen', to: '/aso-ebi/men' },
  { label: 'Bridesmaid', to: '/aso-ebi/women' },
]
</script>

<template>
  <section class="asoebi-band" aria-labelledby="asoebi-title">
    <h2 id="asoebi-title"><RouterLink to="/aso-ebi" class="">Purchase Asoebi</RouterLink></h2>
    <nav class="categories" aria-label="Asoebi categories">
      <RouterLink v-for="c in CATEGORIES" :key="c.to" :to="c.to">{{ c.label }}</RouterLink>
    </nav>
  </section>
</template>

<style scoped>
.asoebi-band {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 32px;
  margin: 0 0 40px; /* joins the map section above */
  padding: 48px 20px;
  background: var(--olive-dark);
  font-family: var(--serif);
}
a { color: var(--cream); text-decoration: none; transition: background 0.2s, color 0.2s; }
a:focus-visible { outline: 2px solid var(--cream); outline-offset: 3px; }

h2 { margin: 0; font-size: 22px; font-weight: 500; line-height: 1; }
.pill {
  display: inline-flex;
  align-items: center;
  min-height: 46px;
  padding: 0 26px;
  border: 1px solid rgba(244, 241, 232, 0.45);
  border-radius: 999px;
}
.pill:hover { background: rgba(244, 241, 232, 0.12); }

.categories { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; width: min(720px, 100%); }
.categories a {
  display: grid;
  place-items: center;
  /* min-height: 34px; */
  padding: 5%;
  font-size: 22px;
  font-weight: 600;
  color: var(--cream);
  border-radius: 94px;
  border: 1px solid gold;
}
.categories a:hover { background: #fffdf7; color: var(--olive-deep); }

@media (max-width: 560px) {
  .categories { grid-template-columns: 1fr; gap: 12px; }
  .categories a { min-height: 56px; }
}
</style>
