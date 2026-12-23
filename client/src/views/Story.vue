<template>
  <section class="page">
    <h1 class="title reveal">
      <span class="script">The</span>
      <span class="display">Details</span>
    </h1>

    <div class="block">
      <h2 class="subhead">Children</h2>
      <p>This event is adults-only.<br />We appreciate your understanding.</p>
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
        The full venue address is:<br />
        Venue name, Street, Town/City, Zip Code<br />
        For those driving to the venue, please use the area code 00001 for directions.
      </p>
      <p>Parking is available at the venue.</p>
    </div>

    <div class="block">
      <h2 class="subhead">Taxis</h2>
      <p>
        Public tranport is limited, but taxis from the nearest town are available.<br />
        Cabcompanyname: <a href="tel:01234567891">01234567891</a><br />
        Taxicompanyname: <a href="tel:01234567891">01234567891</a><br />
        We reccomend booking in advance.
      </p>
    </div>

    <div class="block">
      <h2 class="subhead">Dress code</h2>
      <p>
        We kindly ask guests to wear cocktail or semi-formal attire,<br />
        preferably in any of the following colours;<br />
        Navy, Yellow, Pink and Green.
      </p>
    </div>
  </section>
</template>

<style scoped>
.title { margin: 0 0 30px; display: flex; flex-direction: column; align-items: center; }
.title .script { font-size: 64px; line-height: 0.6; margin-left: 40px; }
.title .display { font-size: clamp(26px, 6vw, 80px); }
.block { text-align: center; margin-top: 34px; }
.block .subhead { font-size: 19px; margin-bottom: 24px; }
.block p { font-size: 21px; line-height: 1.25; margin: 0 0 24px; }
.block p:last-child { margin-bottom: 0; }
.block a[href='#'] { text-decoration: underline; }
.block a[href^='tel'] { text-decoration: none; }
@media (max-width: 700px) { .block br { display: none; } .block p { font-size: 19px; } }
</style>
