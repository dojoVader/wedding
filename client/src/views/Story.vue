<template>
  <section class="page evening">
    <h1 class="title reveal">
      <span class="script">Our</span>
      <span class="display">Story</span>
    </h1>

    <div class="story">
      <p>I still smile when I think about how we met. Two people who had never met before, brought together by a good friend and a project. At the time it just seemed like chance, but now I know it wasn’t. God was already writing our story.</p>
      <p>We started talking and honestly, we never really stopped. We prayed together through the hard days and the happy ones too. We encouraged each other, checked in on each other, and just kept showing up. Somewhere in all of that, our friendship quietly turned into something so much deeper.</p>
      <p>Aderemi will tell you he knew quite early. He saw my heart, and he didn’t waste time pretending otherwise. He was the first to say “I love you” and he made his intentions clear from the start. That meant everything to me.</p>
      <figure class="verse">
        <blockquote>“I have found the one whom my soul loves.”</blockquote>
        <figcaption>Song of Solomon 3:4</figcaption>
      </figure>
      <p>That’s exactly how it feels. Not rushed, not forced, just right. Like God took two separate lives and gently joined them together.</p>
      <figure class="verse">
        <blockquote>“Two are better than one... If either of them falls down, one can help the other up.”</blockquote>
        <figcaption>Ecclesiastes 4:9-10</figcaption>
      </figure>
      <p>That has been us from the beginning. Prayer as our foundation, friendship at the centre, and love growing in between.</p>
      <p>Now I get to choose him, and he gets to choose me, for life. In front of God, our families, and everyone we love.</p>
      <p>And I wouldn’t have it any other way.</p>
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
.title .script { font-size: 64px; line-height: 0.6; margin-left: 0px; }
.title .display { font-size: clamp(40px, 6vw, 80px); }
.story { max-width: 680px; text-align: center; text-wrap: pretty; }
.story p { margin: 0 0 32px; font-family: var(--menu); font-size: 19px; line-height: 1.7; }
.story p:last-child { margin-bottom: 0; }
/* Bible verses, set apart from the story */
.verse { margin: 48px 0; }
.verse blockquote { margin: 0; font-style: italic; font-size: clamp(26px, 4vw, 32px); line-height: 1.3; color: #ecd9a8; text-wrap: balance; }
.verse figcaption { margin-top: 14px; font-family: var(--menu); font-size: 14px; letter-spacing: 0.08em; color: #d9b055; }
@media (max-width: 700px) {
  .evening { padding: 90px 34px; }
  .evening::before { inset: 12px; }
  .story p { margin-bottom: 28px; font-size: 17px; }
}
</style>
