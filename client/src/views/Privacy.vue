<!-- Describes what the site really does. Keep it in step when a form, a cookie or an outside service changes. -->
<template>
  <section class="page">
    <h1 class="title reveal">
      <span class="script">Our</span>
      <span class="display">Privacy Policy</span>
    </h1>

    <div class="policy">
      <p>
        This is the wedding website of Adeyinka Adesanya and Aderemi Okeowo. Here is what we ask for, why we ask,
        and who sees it. We only use your details for our wedding, and we never sell them.
      </p>

      <h2 class="subhead">What we collect</h2>
      <ul>
        <li><strong>RSVP:</strong> your name, phone number, email if you give it, which family you are attending for, your answer, and your entry code.</li>
        <li><strong>Aso Ebi orders:</strong> your name, phone number, email and delivery address if you give them, what you ordered, and your proof of payment.</li>
        <li><strong>Photos:</strong> the pictures you choose to send. Hidden details, such as where a photo was taken, are removed before it leaves your phone.</li>
        <li><strong>Visits:</strong> like most websites, our server notes the internet address and browser of each visit, to keep the site running and safe.</li>
      </ul>

      <h2 class="subhead">How we use it</h2>
      <p>
        To plan the guest list, check entry codes at the door, handle Aso Ebi orders, send you updates about the
        wedding by text or WhatsApp, and collect memories of the day. Photos you send are not shown on this website.
      </p>

      <h2 class="subhead">Who sees it</h2>
      <ul>
        <li>The two of us, and the family and friends helping us with the guest list and Aso Ebi orders.</li>
        <li>KudiSMS, which delivers our text messages. A text can include your name, phone number, answer and entry code.</li>
        <li>Google, which provides the map and some of the lettering on this site. It can see your internet address when they load.</li>
        <li>WhatsApp, if you choose to message us there.</li>
      </ul>

      <h2 class="subhead">Cookies</h2>
      <p>
        We use one small cookie to remember that you have opened the invitation, and another to remember the password
        on the groomsmen and bridesmaids pages. We don’t use cookies for adverts or tracking. The Google map may set its own.
      </p>

      <h2 class="subhead">How long we keep it</h2>
      <p>
        Only until the wedding is over. After the wedding on 27 March 2027, all the data collected through this website
        will be deleted.
      </p>

      <h2 class="subhead">Your choices</h2>
      <p>
        You can ask to see, correct or remove your details or photos at any time. Just tell either of us, or message one of
        the contacts on our <RouterLink to="/aso-ebi">Aso Ebi page</RouterLink>. If we remove your RSVP, your entry code
        will stop working.
      </p>

      <p class="updated">Last updated 30 December 2026</p>
    </div>
  </section>
</template>

<style scoped>
.title { margin: 0 0 40px; display: flex; flex-direction: column; align-items: center; text-align: center; }
.title .script { font-size: 64px; line-height: 0.6; }
.title .display { font-size: clamp(26px, 6vw, 64px); }
.policy { width: 100%; max-width: 680px; font-family: var(--menu); font-size: 18px; line-height: 1.65; text-wrap: pretty; }
.policy .subhead { margin: 44px 0 16px; font-size: 19px; }
.policy p { margin: 0; }
ul { margin: 0; padding-left: 1.3em; }
li + li { margin-top: 12px; }
/* TT2020 has one weight, and the browser's own bold is too heavy */
strong { font-weight: 400; -webkit-text-stroke: 0.5px currentColor; }
.policy .updated { margin-top: 44px; font-size: 15px; }
@media (max-width: 700px) { .policy { font-size: 16px; } }
</style>
