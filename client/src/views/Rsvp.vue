<script setup>
import { reactive, ref } from 'vue'

const form = reactive({ names: '', attending: '', dietary: '', dietaryDetails: '' })
const status = ref('idle') // idle | sending | done
const error = ref('')

function submit() {
  error.value = ''
  if (!form.names.trim()) return (error.value = 'Please enter your names.')
  if (!form.attending) return (error.value = 'Please let us know if you will be attending.')
  status.value = 'sending'
  // No backend: keep responses in the browser. Swap this for an API call to collect them.
  const saved = JSON.parse(localStorage.getItem('rsvps') || '[]')
  saved.push({ ...form, submittedAt: new Date().toISOString() })
  localStorage.setItem('rsvps', JSON.stringify(saved))
  setTimeout(() => (status.value = 'done'), 600)
}
</script>

<template>
  <section class="page painted" id="rsvp">
    <form class="rsvp reveal" @submit.prevent="submit" novalidate>
      <h1>RSVP</h1>

      <template v-if="status !== 'done'">
        <label class="q" for="names">Your names</label>
        <input id="names" v-model="form.names" type="text" autocomplete="name" />

        <fieldset>
          <legend class="q">Will you be attending?</legend>
          <label class="choice" :class="{ on: form.attending === 'yes' }">
            <input v-model="form.attending" type="radio" value="yes" /> Yes, we can’t wait
          </label>
          <label class="choice" :class="{ on: form.attending === 'no' }">
            <input v-model="form.attending" type="radio" value="no" /> Sadly, we cannot attend
          </label>
        </fieldset>

        <fieldset>
          <legend class="q">Do you have any dietary requirements?</legend>
          <label class="choice" :class="{ on: form.dietary === 'no' }">
            <input v-model="form.dietary" type="radio" value="no" /> No
          </label>
          <label class="choice" :class="{ on: form.dietary === 'yes' }">
            <input v-model="form.dietary" type="radio" value="yes" /> Yes
          </label>
        </fieldset>

        <label class="q" for="dietary">If yes, please specify here</label>
        <input id="dietary" v-model="form.dietaryDetails" type="text" />

        <button type="submit" :disabled="status === 'sending'">
          {{ status === 'sending' ? 'Sending…' : 'Submit' }}
        </button>
        <p v-if="error" class="error" role="alert">{{ error }}</p>
      </template>

      <p v-else class="thanks" role="status">
        Thank you, {{ form.names }}!<br />
        {{ form.attending === 'yes' ? 'We can’t wait to celebrate with you.' : 'You will be missed.' }}
      </p>
    </form>
  </section>
</template>

<style scoped>
.page { min-height: calc(100vh - var(--nav-h)); }
.rsvp {
  width: min(500px, 100%);
  background: #737033;
  color: var(--cream);
  font-family: var(--sans);
  padding: 28px 26px 30px;
  display: flex;
  flex-direction: column;
}
h1 { font-weight: 400; font-size: 26px; margin: 0 0 24px; letter-spacing: 0.02em; }
fieldset { border: 0; padding: 0; margin: 0; }
.q, legend {
  display: block;
  padding: 0;
  text-transform: uppercase;
  font-size: 11.5px;
  letter-spacing: 0.06em;
  margin: 0 0 8px;
}
input[type='text'] {
  width: 100%;
  background: transparent;
  border: 1px solid rgba(255, 250, 243, 0.45);
  border-radius: 4px;
  color: var(--cream);
  font: inherit;
  padding: 8px 10px;
  margin-bottom: 28px;
}
input[type='text']:focus { outline: none; border-color: var(--cream); }
.choice {
  display: flex;
  align-items: center;
  min-height: 66px;
  padding: 0 8px;
  margin-bottom: 6px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.1);
  text-transform: uppercase;
  font-size: 11.5px;
  letter-spacing: 0.04em;
  cursor: pointer;
  transition: background 0.2s;
}
.choice:hover { background: rgba(255, 255, 255, 0.15); }
.choice.on { background: rgba(255, 255, 255, 0.24); box-shadow: inset 0 0 0 1px rgba(255, 250, 243, 0.6); }
.choice input { position: absolute; opacity: 0; pointer-events: none; }
fieldset { margin-bottom: 22px; }
button {
  margin-top: -4px;
  border: 0;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.12);
  color: var(--cream);
  font: inherit;
  font-size: 16px;
  text-transform: uppercase;
  padding: 9px;
  cursor: pointer;
  transition: background 0.2s;
}
button:hover:not(:disabled) { background: rgba(255, 255, 255, 0.22); }
.error { font-size: 13px; margin: 12px 0 0; text-align: center; }
.thanks { font-family: var(--serif); font-size: 22px; text-align: center; line-height: 1.4; margin: 10px 0; }
</style>
