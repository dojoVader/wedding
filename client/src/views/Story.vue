<template>
  <section class="page evening">
    <h1 class="title reveal">
      <span class="script">Our</span>
      <span class="display">Story</span>
    </h1>

    <div class="story">
      <p>In 2025, a new chapter began for two people who had never met and had no idea how connected their lives would become. Then a great friend and a project brought us together, entirely by chance. Or perhaps it wasn’t chance at all.</p>
      <p>We started talking, and we never stopped. Through low moments and happy ones, we prayed, encouraged each other and simply showed up. Somewhere along the way, friendship became something deeper.</p>
      <p>Aderemi already knew he had found what he wanted in Adeyinka: her thoughtfulness, her sincerity and her genuine care for people. Not one to waste time, he said “I love you” first and made his intentions clear.</p>
      <p>Between Nigeria and the UK came our first date, birthdays, Valentine’s and many moments we will always treasure.</p>
      <p>Then, on 4 September 2026, after an intimate dinner, Aderemi got down on one knee, with Adeyinka’s sister and a few of his family members there to witness it. The man who was meant to help her with a project asked her to be his partner for life, to love, to cherish and to explore the world with.</p>
      <p class="answer">Her answer? <span class="script">“Yes, I do!”</span></p>
      <p>And so, with prayer as our foundation and friendship at our heart, we are declaring our love and choosing to be bound together, forever, before our family and friends.</p>
    </div>
  </section>
</template>

<style scoped>
/* Dark olive with a fine gold border, to match the homepage */
.evening { position: relative; padding: 130px 24px; background: linear-gradient(#3b3a20, #2c2a19); color: var(--cream); }
.evening::before { content: ''; position: absolute; inset: 26px; border: 1px solid rgba(217, 176, 85, 0.55); pointer-events: none; }
.evening .script { color: #ecd9a8; }
.evening .display { color: var(--cream); }
.title { margin: 0 0 40px; display: flex; flex-direction: column; align-items: center; }
.title .script { font-size: 64px; line-height: 0.6; margin-left: -40px; }
.title .display { font-size: clamp(40px, 6vw, 80px); }
.story { max-width: 680px; text-align: center; text-wrap: pretty; }
.story p { margin: 0 0 26px; font-size: 21px; line-height: 1.45; }
.story p:last-child { margin-bottom: 0; }
.story .answer { margin: 40px 0; }
.answer .script { display: block; margin-top: 8px; font-size: clamp(44px, 7vw, 64px); line-height: 1.2; }
@media (max-width: 700px) {
  .evening { padding: 90px 34px; }
  .evening::before { inset: 12px; }
  .story p { font-size: 19px; }
}
</style>
