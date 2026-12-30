<script setup>
import { reactive, ref, computed, onMounted } from 'vue'

const COUNTRIES = [
  { flag: '🇳🇬', name: 'Nigeria', code: '234' },
  { flag: '🇬🇧', name: 'United Kingdom', code: '44' },
  { flag: '🇺🇸', name: 'United States / Canada', code: '1' },
  { flag: '🇮🇪', name: 'Ireland', code: '353' },
  { flag: '🇬🇭', name: 'Ghana', code: '233' },
  { flag: '🇿🇦', name: 'South Africa', code: '27' },
  { flag: '🇰🇪', name: 'Kenya', code: '254' },
  { flag: '🇦🇪', name: 'United Arab Emirates', code: '971' },
  { flag: '🇩🇪', name: 'Germany', code: '49' },
  { flag: '🇫🇷', name: 'France', code: '33' },
  { flag: '🇳🇱', name: 'Netherlands', code: '31' },
]
const OFFLINE = 'Sorry, we couldn’t reach the server. Please try again.'

const form = reactive({ name: '', email: '', country: '234', phone: '', familyId: '', attending: null })
const error = ref('')
const sending = ref(false)
const done = ref(false)
const code = ref(null) // ticket code for guests who accept

// Families come from the server; the admin creates them with their tickets.
const families = ref([])
const familiesLoaded = ref(false)
// Every ticket of every family is claimed: the form closes (the server refuses too).
const closed = computed(() => families.value.length > 0 && families.value.every((f) => f.full))

async function loadFamilies() {
  try {
    const res = await fetch('/api/families')
    if (!res.ok) throw new Error()
    families.value = await res.json()
    // A family that filled up since it was picked can't be chosen any more.
    if (families.value.find((f) => f.id === form.familyId)?.full) form.familyId = ''
  } catch {
    error.value = OFFLINE
  } finally {
    familiesLoaded.value = true
  }
}
onMounted(loadFamilies)

const country = computed(() => COUNTRIES.find((c) => c.code === form.country))

// Full international number. A number typed with its own "+code" is used as it is,
// which covers countries missing from the list.
const fullPhone = computed(() => {
  const p = form.phone.trim()
  if (p.startsWith('+')) return '+' + p.replace(/\D/g, '')
  const digits = p.replace(/\D/g, '').replace(/^0+/, '')
  return digits ? `+${form.country}${digits}` : ''
})

function validate() {
  const digits = fullPhone.value.length - 1
  if (!form.name.trim()) return 'Please enter your full name.'
  if (form.email.trim() && !/^\S+@\S+\.\S+$/.test(form.email.trim())) return 'Please enter a valid email address.'
  if (digits < 8 || digits > 15)
    return 'Please enter a valid WhatsApp number. Outside the listed countries? Start it with + and your country code.'
  if (!form.familyId) return 'Please select a family.'
  if (form.attending === null) return 'Please let us know if you will attend.'
  return ''
}

// Saves the RSVP. Guests who accept get back their ticket code.
async function saveRsvp(rsvp) {
  let res
  try {
    res = await fetch('/api/rsvp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(rsvp),
    })
  } catch {
    throw new Error(OFFLINE)
  }
  const body = await res.json().catch(() => ({}))
  if (res.status === 409) loadFamilies() // places may have run out meanwhile
  if (!res.ok) throw new Error(typeof body.message === 'string' ? body.message : OFFLINE)
  return body
}

async function submit() {
  error.value = validate()
  if (error.value) return
  sending.value = true
  try {
    const result = await saveRsvp({
      name: form.name.trim(),
      email: form.email.trim(),
      phone: fullPhone.value,
      familyId: form.familyId,
      attending: form.attending,
    })
    code.value = result.code
    done.value = true
  } catch (err) {
    error.value = err.message
  } finally {
    sending.value = false
  }
}
</script>

<template>
  <section id="rsvp" class="rsvp-section page" aria-labelledby="rsvp-title">
    <div class="card">
      <div class="intro">
        <p class="eyebrow">Kindly RSVP with your details</p>
        <h2 id="rsvp-title" class="display">Will you join us?</h2>
        <p class="lead">
             One RSVP per person, please. Once you select “Joyfully accepts,” you can let us know which side of the family/couple you’re attending for.
        </p>
        <p v-if="!done && !closed" class="lead notice">
          To ensure a seamless and enjoyable celebration for everyone, admission is strictly by invitation and confirmed
          RSVP. Kindly have your individual entry code available upon arrival.
        </p>
      </div>

      <div v-if="done" class="thanks" role="status">
        <p class="script">Thank you, {{ form.name.trim().split(/\s+/)[0] }}</p>
        <p class="lead">
          {{ form.attending ? 'We can’t wait to celebrate with you!' : 'You will be missed. Thank you for letting us know.' }}
        </p>
        <div v-if="code" class="ticket">
          <span class="label">Your ticket code</span>
          <strong class="code">{{ code }}</strong>
          <span class="hint">Please save it, for example with a screenshot.</span>
        </div>
      </div>

      <div v-else-if="closed" class="thanks" role="status">
        <p class="script">Thank you</p>
        <p class="lead">
          All places have now been taken, so RSVPs are closed. Thank you so much for your interest and your love.
        </p>
      </div>

      <form v-else class="fields" novalidate @submit.prevent="submit" @input="error = ''">
        <div class="row">
          <label class="field">
            <span class="label">Full name</span>
            <input v-model="form.name" placeholder="John Doe" autocomplete="name" required />
          </label>
          <label class="field">
            <span class="label">Email</span>
            <input v-model="form.email" type="email" placeholder="you@email.com" autocomplete="email" />
          </label>
        </div>

        <div class="field">
          <label class="label" for="rsvp-phone">Phone number <em>(for WhatsApp updates)</em></label>
          <div class="phone">
            <label class="country">
              <span aria-hidden="true">{{ country.flag }} +{{ country.code }}</span>
              <select v-model="form.country" aria-label="Country code" @change="error = ''">
                <option v-for="c in COUNTRIES" :key="c.name" :value="c.code">{{ c.flag }} {{ c.name }} +{{ c.code }}</option>
              </select>
            </label>
            <input
              id="rsvp-phone"
              v-model="form.phone"
              type="tel"
              placeholder="0802 123 4567"
              autocomplete="tel-national"
              required
            />
          </div>
        </div>



        <label class="field">
          <span class="label">Family</span>
          <select v-model="form.familyId" class="select" :class="{ empty: !form.familyId }" required @change="error = ''">
            <option value="" disabled>
              {{ !familiesLoaded ? 'Loading…' : families.length ? 'Select a side' : 'RSVPs are not open yet' }}
            </option>
            <option v-for="f in families" :key="f.id" :value="f.id" :disabled="f.full">
              {{ f.name }} family &amp; friends{{ f.full ? ' (full)' : '' }}
            </option>
          </select>
        </label>

        <fieldset class="field">
          <legend class="label">Will you attend?</legend>
          <div class="row">
            <label class="choice" :class="{ on: form.attending === true }">
              <input v-model="form.attending" type="radio" name="attending" :value="true" />
              Joyfully accepts
            </label>
            <label class="choice" :class="{ on: form.attending === false }">
              <input v-model="form.attending" type="radio" name="attending" :value="false" />
              Regretfully declines
            </label>
          </div>
        </fieldset>


<br/>
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <button type="submit" class="submit" :disabled="sending">{{ sending ? 'Sending…' : 'Submit' }}</button>
      </form>
    </div>
  </section>
</template>

<style scoped>
.rsvp-section { padding-top: 40px; scroll-margin-top: var(--nav-h); }
.card {
  width: min(1000px, 100%);
  display: grid;
  grid-template-columns: 1fr 1.1fr;
  gap: 56px;
  padding: 72px 64px;
  background: #fbf8f1;
  /* Thin inner frame */
  outline: 1px solid rgba(139, 137, 71, 0.55);
  outline-offset: -12px;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.12);
  border-radius: 7px;
}

.eyebrow,
.label {
  font-family: var(--menu);
  text-transform: uppercase;
  color: var(--olive-dark);
}
.eyebrow { font-size: 13px; letter-spacing: 0.3em; margin: 0 0 24px; font-weight: 700; }
.label { display: block; font-size: 12px; letter-spacing: 0.12em; margin-bottom: 8px; padding: 0; }
.label em { font-style: italic; text-transform: none; letter-spacing: 0.02em; }
h2 { font-family: var(--menu); font-size: clamp(22px, 6vw, 32px); line-height: 1.15; margin-bottom: 28px; }
.lead { font-family: var(--menu); font-size: 19px; line-height: 1.6; margin: 0; }
.notice { margin-top: 28px; padding-left: 16px; border-left: 2px solid #c2a35a; font-size: 17px; }

.fields { display: flex; flex-direction: column; gap: 22px; }
.row { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
.field { display: block; min-width: 0; }
fieldset { border: 0; margin: 0; padding: 0; }

input,
.select,
.country {
  width: 100%;
  height: 56px;
  padding: 0 16px;
  font: inherit;
  font-size: 19px;
  color: var(--ink);
  background: #fffdf7;
  border: 1px solid #d9d5c3;
  border-radius: 2px;
}
input::placeholder { color: #a4a28c; font-style: italic; }
input:focus-visible,
.select:focus-visible,
.country:focus-within { outline: none; border-color: var(--olive); box-shadow: 0 0 0 3px rgba(139, 137, 71, 0.18); }

.select {
  appearance: none;
  cursor: pointer;
  padding-right: 40px;
  background: #fffdf7 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8'%3E%3Cpath d='M1 1l5 5 5-5' fill='none' stroke='%238b8947' stroke-width='1.5'/%3E%3C/svg%3E") right 16px center no-repeat;
}
.select.empty { color: #a4a28c; }

.phone { display: grid; grid-template-columns: 112px 1fr; gap: 10px; }
/* Shows the flag and code; the real select sits invisibly on top */
.country { position: relative; display: flex; align-items: center; justify-content: center; white-space: nowrap; }
.country select { position: absolute; inset: 0; width: 100%; opacity: 0; cursor: pointer; font-size: 16px; }

.choice {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 56px;
  font-family: var(--menu);
  font-size: 16px;
  color: var(--olive-deep);

  border-radius: 2px;
  cursor: pointer;
  transition: background 0.2s, color 0.2s;
}
.choice:hover { background: rgba(139, 137, 71, 0.08); }
.choice.on { background: var(--olive-deep); border-color: var(--olive-deep); color: var(--cream); }
.choice:focus-within { box-shadow: 0 0 0 3px rgba(139, 137, 71, 0.3); }
.choice input { position: absolute; opacity: 0; pointer-events: none; width: 1px; height: 1px; }

.submit {
  height: 56px;
  margin-top: 4px;
  font-family: var(--display);
  font-size: 16px;
  letter-spacing: 0.3em;
  text-transform: uppercase;
  color: var(--cream);
  background: var(--olive-deep);
  border: 0;
  border-radius: 2px;
  cursor: pointer;
}
.submit:disabled { opacity: 0.6; cursor: wait; }
.error { margin: 0; color: #9a3b2e; font-family: var(--menu); font-size: 15px; text-align: center; }

.thanks { display: flex; flex-direction: column; justify-content: center; align-items: flex-start; gap: 12px; }
.thanks .script { font-size: 56px; margin: 0; line-height: 1.1; }
.ticket {
  margin-top: 12px;
  padding: 18px 22px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  border: 1px dashed var(--olive);
  border-radius: 2px;
  background: #fffdf7;
}
.ticket .label { margin: 0; }
.code { font-family: var(--display); font-size: 30px; letter-spacing: 0.08em; color: var(--olive-deep); font-weight: 400; }
.hint { font-family: var(--menu); font-size: 14px; }

@media (max-width: 860px) {
  .rsvp-section { scroll-margin-top: 0; } /* no menu bar on phones */
  .card { grid-template-columns: 1fr; gap: 36px; padding: 52px 32px; }
}
@media (max-width: 520px) {
  .rsvp-section { padding: 24px 12px 60px; }
  .card { padding: 44px 24px; }
  .row { grid-template-columns: 1fr; }
  .phone { grid-template-columns: 104px 1fr; }
}
</style>
