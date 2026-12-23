<template>
  <section class="page painted">
    <h1 class="script title reveal">Travel</h1>

    <article class="panel reveal">
      <h2 class="subhead">Flights and Airports</h2>
      <p>
        If you’re travelling from the United States, the easiest route is to fly into either London Heathrow
        or Birmingham Airport. From there, the Cotswolds are easily accessible by car or train.
      </p>
      <p>
        Heathrow is around a 1.5–2 hour drive, while Birmingham Airport is slightly closer at
        approximately 1–1.5 hours. Car hire is available at both airports and is often the most convenient
        way to explore the area.
      </p>
      <p>
        Alternatively, you can take a train from London or Birmingham to nearby stations such as
        Moreton-in-Marsh, Kingham, or Cheltenham, followed by a short taxi ride to your accommodation.
      </p>
    </article>

    <article class="panel reveal" style="animation-delay: 0.15s">
      <h2 class="subhead">Getting Around</h2>
      <p>
        While trains in England are reliable and connect most major cities, we would recommend hiring a car
        if you’re planning to stay in the Cotswolds. The villages are spread out, and having your own
        transport will make it much easier to explore.
      </p>
      <p>
        If you prefer not to drive, taxis are available locally, though they should be booked in advance
        where possible.
      </p>
    </article>
  </section>
</template>

<style scoped>
.page { position: relative; isolation: isolate; }
.page::before {
  content: '';
  position: absolute;
  inset: 0;
  background: rgba(196, 190, 120, 0.5);
  z-index: -1;
}
.title { color: var(--cream); font-size: clamp(72px, 8vw, 110px); margin: 0 0 10px; line-height: 1.2; }
.panel {
  background: var(--cream);
  width: min(740px, 100%);
  padding: 30px 30px 36px;
  margin-bottom: 16px;
}
.panel .subhead { font-size: 24px; margin-bottom: 22px; }
.panel p { margin: 0 0 18px; font-size: 16.5px; line-height: 1.2; }
.panel p:last-child { margin-bottom: 0; }
</style>
