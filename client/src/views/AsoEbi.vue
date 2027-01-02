<script setup>
import { ref, reactive, computed } from 'vue'

// The order form. By default it is everyone's; the groomsmen and bridesmaid pages pass
// their own item and account. The server has the same items (server/src/asoebi/catalogue.ts)
// and works out the real total from them.
const props = defineProps({
  form: { type: String, default: 'guest' }, // guest | men | women
  title: { type: String, default: 'Asoebi' },
  items: {
    type: Array,
    default: () => [
      { id: 'w', title: 'For Women', desc: 'Aso ebi with Jacob head tie', price: 150000 },
      { id: 'g', title: 'Jacob Gele', desc: 'Head tie only', price: 35000 },
      { id: 'm10', title: 'For Men — 10 Yards', desc: 'With fila', price: 400000 },
      { id: 'm5', title: 'For Men — 5 Yards', desc: 'With fila', price: 200000 },
      { id: 'f', title: 'Fila', desc: 'Cap only', price: 10000 },
    ],
  },
  account: {
    type: Object,
    default: () => ({ name: 'Adebukola Salako', bank: 'GTBank', number: '0230174101' }),
  },
})
const MAX_QTY = 5
const MAX_FILE = 1024 * 1024
const FILE_HINT = 'JPG, PNG or PDF · max 1MB'
// Orders close at the end of 31 Jan 2027, Lagos time (UTC+1).
const DEADLINE = new Date('2027-01-31T23:59:59+01:00')
const isClosed = () => Date.now() > DEADLINE.getTime()
const fmt = (n) => '₦' + n.toLocaleString('en-NG')

const fields = reactive({ name: '', phone: '', email: '', address: '' })
const qty = reactive({})
const file = ref(null)
const fileInput = ref(null)
const error = ref('')
const submitting = ref(false)
const copied = ref(false)
const view = ref(isClosed() ? 'closed' : 'form') // form | thanks | closed
const submitted = ref({ firstName: '', items: [], total: 0 })

const total = computed(() => props.items.reduce((t, i) => t + (qty[i.id] || 0) * i.price, 0))

function bump(id, d) {
  qty[id] = Math.min(MAX_QTY, Math.max(0, (qty[id] || 0) + d))
  error.value = ''
}

function onFile(e) {
  const f = e.target.files?.[0]
  if (f && f.size > MAX_FILE) {
    file.value = null
    e.target.value = ''
    error.value = 'File must be 1MB or less.'
    return
  }
  file.value = f || null
  error.value = ''
}

async function copyAccount() {
  try {
    await navigator.clipboard.writeText(props.account.number)
  } catch {}
  copied.value = true
  setTimeout(() => (copied.value = false), 1600)
}

async function submit() {
  const name = fields.name.trim()
  const phone = fields.phone.trim()
  const email = fields.email.trim()
  const address = fields.address.trim()

  if (isClosed()) return (view.value = 'closed')
  if (!name || !phone) return (error.value = 'Please enter your name and phone number.')
  if (email && !/^\S+@\S+\.\S+$/.test(email)) return (error.value = 'Please enter a valid email address.')
  if (!total.value) return (error.value = 'Please select at least one item.')
  if (!file.value) return (error.value = 'Please upload your proof of payment.')

  submitting.value = true
  error.value = ''

  try {
    const body = new FormData()
    body.append('form', props.form)
    body.append('name', name)
    body.append('phone', phone)
    body.append('email', email)
    body.append('address', address)
    body.append('items', JSON.stringify(props.items.filter((i) => qty[i.id]).map((i) => ({ id: i.id, qty: qty[i.id] }))))
    body.append('proof', file.value)

    const res = await fetch('/api/asoebi/orders', { method: 'POST', body })
    const data = await res.json().catch(() => ({}))
    if (res.status === 403) return (view.value = 'closed')
    if (!res.ok) {
      error.value =
        res.status === 413
          ? 'File must be 1MB or less.'
          : res.status < 500 && data.message
            ? data.message
            : 'Sorry, something went wrong saving your order. Please try again, or contact the coordinator on WhatsApp.'
      return
    }

    // The order as the server priced it.
    submitted.value = { firstName: name.split(/\s+/)[0], items: data.items, total: data.total }
    view.value = 'thanks'
    window.scrollTo({ top: 0, behavior: 'smooth' })
  } catch (err) {
    console.error(err)
    error.value = 'We couldn’t reach the server. Please check your connection and try again.'
  } finally {
    submitting.value = false
  }
}

function reset() {
  Object.assign(fields, { name: '', phone: '', email: '', address: '' })
  for (const k of Object.keys(qty)) delete qty[k]
  file.value = null
  if (fileInput.value) fileInput.value.value = ''
  error.value = ''
  view.value = 'form'
  window.scrollTo({ top: 0, behavior: 'smooth' })
}
</script>

<template>
  <!-- The groomsmen and bridesmaid forms use the typewriter font; everyone's form doesn't -->
  <div class="asoebi" :class="{ typed: form !== 'guest' }">
    <div class="wrap">
      <main class="card">
        <header class="head">
          <div class="script couple">Adeyinka &amp; Aderemi</div>
          <h1>{{ title }} - Saturday 27th, March 2027</h1>
          <div class="sub">Use this form for your Asoebi preference</div>
          <div class="deadline">Deadline: <strong>31st January 2027</strong></div>
        </header>

        <!-- Thank-you view -->
        <section v-if="view === 'thanks'" class="thanks" aria-live="polite">
          <div class="thanks-title">Thank you, {{ submitted.firstName }}</div>
          <p>Thank you for your submission. An asoebi coordinator will reach out to you for delivery.</p>
          <div class="summary">
            <div v-for="i in submitted.items" :key="i.id">
              <span>{{ i.qty }} × {{ i.title }}</span>
              <span>{{ fmt(i.qty * i.price) }}</span>
            </div>
            <div class="sum-total">
              <span>Total</span>
              <span>{{ fmt(submitted.total) }}</span>
            </div>
          </div>
          <button class="btn-outline button-link button-clear" type="button" style="margin-top: 14px" @click="reset">
            Submit another response
          </button>
        </section>

        <!-- Shown after the deadline -->
        <section v-else-if="view === 'closed'" class="closed">
          <div class="caps">Orders are closed</div>
          <p>
            The deadline for asoebi orders was 31st January 2027. For enquiries, contact
            <a href="https://wa.me/447543147582" target="_blank" rel="noopener">Adebukola Salako</a> or
            <a href="https://wa.me/447742496177" target="_blank" rel="noopener">Adebukonla Adesanya</a> on WhatsApp.
          </p>
        </section>

        <!-- Form view -->
        <form v-else class="body" novalidate @submit.prevent="submit" @input="error = ''">
          <div class="section">
            <div class="sec-title"><span class="sec-num">i.</span><span class="caps">Your details</span></div>
            <label class="field">
              <span>Name *</span>
              <input v-model="fields.name" class="input" placeholder="Fullname or Nickname" autocomplete="name" required />
            </label>
            <label class="field">
              <span>Phone Number *</span>
              <input
                v-model="fields.phone"
                class="input"
                placeholder="WhatsApp Phone Number"
                inputmode="tel"
                autocomplete="tel"
                required
              />
              <span class="help">An active WhatsApp number you can be reached on, including the country code.</span>
            </label>
            <label class="field">
              <span>Email Address</span>
              <input v-model="fields.email" class="input" type="email" placeholder="you@email.com" autocomplete="email" />
            </label>
          </div>

          <div class="section">
            <div class="sec-title">
              <span class="sec-num">ii.</span><span class="caps">What asoebi are you buying? *</span>
            </div>
            <div class="hint tight">You can pick multiple if you are buying for more than just yourself.</div>
            <div class="items">
              <div v-for="i in items" :key="i.id" class="item" :class="{ on: qty[i.id] }">
                <div class="item-info">
                  <div class="item-title">{{ i.title }}</div>
                  <div class="item-desc">{{ i.desc }}</div>
                  <div class="item-price">{{ fmt(i.price) }}</div>
                </div>
                <div class="stepper">
                  <button type="button" class="button-clear" :aria-label="`Decrease ${i.title}`" @click="bump(i.id, -1)">−</button>
                  <output aria-live="polite">{{ qty[i.id] || 0 }}</output>
                  <button type="button" class="button-clear" :aria-label="`Increase ${i.title}`" @click="bump(i.id, 1)">+</button>
                </div>
              </div>
            </div>
            <div class="total">
              <span class="caps">Total</span>
              <span class="total-amt">{{ fmt(total) }}</span>
            </div>
            <label class="field" style="margin-top: 8px">
              <span>What address should it be delivered to?</span>
              <textarea
                v-model="fields.address"
                class="input"
                rows="3"
                placeholder="Delivery address"
                autocomplete="street-address"
              />
            </label>
          </div>

          <div class="section">
            <div class="sec-title"><span class="sec-num">iii.</span><span class="caps">Payment Information</span></div>
            <div class="sub" style="text-wrap: pretty">
              Please make payment to the account below and upload your proof of payment.
            </div>
            <div class="bank">
              <div class="bank-grid">
                <span>Account name</span><span class="v">{{ account.name }}</span>
                <span>Bank</span><span class="v">{{ account.bank }}</span>
              </div>
              <div class="acct-row">
                <span class="acct">{{ account.number }}</span>
                <button class="btn-outline button-link button-clear" type="button" @click="copyAccount">{{ copied ? 'Copied' : 'Copy' }}</button>
              </div>
            </div>
            <label class="field">
              <span>Upload Proof of Payment *</span>
              <div class="drop">
                <span>{{ file ? '✓ ' + file.name : FILE_HINT }}</span>
                <input
                  ref="fileInput"
                  type="file"
                  accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                  @change="onFile"
                />
              </div>
            </label>
          </div>

          <div class="submit-area">
            <div v-if="error" class="error" role="alert">{{ error }}</div>
            <button class="btn-primary" type="submit" :disabled="submitting">
              {{ submitting ? 'Submitting…' : 'Submit' }}
            </button>
          </div>

          <div class="enquiries">
            <div class="caps">Enquiries</div>
            <div class="sub">For further enquiries about asoebi, contact</div>
            <a class="enq-name" href="https://wa.me/2348060475612" target="_blank" rel="noopener">Mrs Olubunmi Adesanya</a>
            <a class="btn-outline button-link button-clear" href="https://wa.me/2348060475612" target="_blank" rel="noopener">
              WhatsApp · +234 806 047 5612
            </a>
            <div class="sub" style="margin-top: 10px">or</div>
            <a class="enq-name" href="https://wa.me/2348088051909" target="_blank" rel="noopener">Mrs Oluseyi Iziengbeaya</a>
            <a class="btn-outline button-link button-clear" href="https://wa.me/2348088051909" target="_blank" rel="noopener">
              WhatsApp · +234 808 805 1909
            </a>
          </div>
        </form>

        <div class="signoff">with love, Adeyinka Adesanya &amp; Aderemi Okeowo</div>
        <p class="disclaimer">
          This form is managed by the families of Adeyinka &amp; Aderemi, who are responsible for its questions, any
          files you upload and any details shown here. Your responses go directly to the asoebi coordinators.
        </p>
      </main>
    </div>
  </div>
</template>

<style scoped>
/* Palette is local to this page (prefixed so it doesn't clash with the site's own --ink). */
.asoebi {
  --a-ink: #4f5a2c;
  --a-ink-dark: #3a4220;
  --a-page: #f4f1e8;
  --a-card: #fbf8f1;
  --a-field: #fffdf7;
  --a-line: #d9d5c3;
  --a-line-soft: #dcd7c2;
  --a-muted: #a4a28c;
  --a-err: #9a3b2e;
  font-family: 'Lora', Georgia, serif;
  color: var(--a-ink);
  font-size: 16px;
  line-height: normal;
}
.asoebi a { color: var(--a-ink); }
.asoebi a:hover { color: var(--a-ink-dark); }
.asoebi input,
.asoebi textarea,
.asoebi button { font: inherit; }
.asoebi input::placeholder,
.asoebi textarea::placeholder { color: var(--a-muted); }

.wrap { min-height: 100vh; padding: 40px 16px 64px; display: flex; justify-content: center; }
.card {
  width: 100%;
  max-width: 620px;
  background: var(--a-card);
  box-shadow: 0 1px 2px rgba(60, 55, 30, 0.08), 0 18px 50px rgba(60, 55, 30, 0.12);
  position: relative;
  overflow: hidden;
}

.head {
  padding: 28px 40px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  border-bottom: 1px solid var(--a-line-soft);
}
.script { font-family: 'Pinyon Script', cursive; color: inherit; }
.couple { font-size: 30px; line-height: 1.2; }
h1 { margin: 0; font-family: 'Cormorant Garamond', serif; font-size: 22px; font-weight: 600; line-height: 1.15; }
.sub { font-size: 14px; }
.deadline {
  align-self: flex-start;
  font-size: 13px;
  letter-spacing: 0.04em;
  padding: 6px 12px;
  border: 1px solid var(--a-ink);
  border-radius: 2px;
}
.closed { padding: 48px 40px 56px; text-align: center; display: flex; flex-direction: column; gap: 12px; align-items: center; }
.closed p { font-family: 'Cormorant Garamond', serif; font-style: italic; font-size: 20px; max-width: 420px; margin: 0; }

.body { padding: 36px 40px 44px; display: flex; flex-direction: column; gap: 36px; }
.section { display: flex; flex-direction: column; gap: 14px; }
.sec-title { display: flex; align-items: baseline; gap: 12px; }
.sec-num { font-family: 'Pinyon Script', cursive; font-size: 30px; }
.caps { font-family: 'Cormorant Garamond', serif; font-size: 15px; letter-spacing: 0.26em; text-transform: uppercase; }
.hint { font-size: 13px; }
.hint.tight { margin-top: -6px; }

.field { display: flex; flex-direction: column; gap: 6px; }
.field > span:first-child { font-size: 13px; }
.help { font-size: 12px; }
.input {
  padding: 13px 14px;
  border: 1px solid var(--a-line);
  background: var(--a-field);
  color: var(--a-ink);
  font-size: 16px;
  outline: none;
  border-radius: 2px;
  width: 100%;
}
.input:focus { border-color: var(--a-ink); box-shadow: 0 0 0 3px rgba(91, 98, 54, 0.15); }
textarea.input { resize: vertical; }

.items { display: flex; flex-direction: column; gap: 10px; }
.item {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px 16px 16px 18px;
  border: 1px solid var(--a-line-soft);
  background: var(--a-field);
  border-radius: 2px;
  transition: border-color 0.2s;
}
.item.on { border-color: var(--a-ink); }
.item-info { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
.item-title { font-family: 'Cormorant Garamond', serif; font-size: 21px; font-weight: 600; line-height: 1.2; }
.item-desc { font-size: 13px; }
.item-price { font-size: 15px; font-weight: 500; margin-top: 2px; }
.stepper {
  display: flex;
  align-items: center;
  border: 1px solid var(--a-line);
  background: var(--a-field);
  border-radius: 2px;
  flex-shrink: 0;
}
.stepper button {
  width: 44px;
  height: 44px;
  border: none;
  background: transparent;
  font-size: 20px;
  color: var(--a-ink);
  cursor: pointer;
}
.stepper output { width: 32px; text-align: center; font-size: 16px; }

.total {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  padding: 16px 0 0;
  border-top: 1px solid var(--a-line);
  margin-top: 6px;
}
.total-amt { font-family: 'Cormorant Garamond', serif; font-size: 32px; font-weight: 600; }

.bank { border: 1px solid var(--a-ink); padding: 24px; border-radius: 2px; display: flex; flex-direction: column; gap: 14px; }
.bank-grid { display: grid; grid-template-columns: auto 1fr; gap: 8px 20px; font-size: 14px; }
.bank-grid .v { text-align: right; font-weight: 500; }
.acct-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  border-top: 1px solid var(--a-line-soft);
  padding-top: 14px;
  flex-wrap: wrap;
}
.acct { font-family: 'Cormorant Garamond', serif; font-size: 32px; font-weight: 600; letter-spacing: 0.08em; }

.btn-outline {
  height: 44px;
  padding: 0 18px;
  border: 1px solid var(--a-ink);
  background: transparent;
  color: var(--a-ink);
  font-family: 'Cormorant Garamond', serif;
  font-size: 14px;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  cursor: pointer;
  border-radius: 2px;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}
.btn-primary {
  height: 56px;
  border: none;
  background: var(--a-ink);
  color: var(--a-card);
  font-family: 'Cormorant Garamond', serif;
  font-size: 16px;
  letter-spacing: 0.3em;
  text-transform: uppercase;
  cursor: pointer;
  border-radius: 2px;
  width: 100%;
}
.btn-primary:disabled { opacity: 0.6; cursor: wait; }

.drop {
  position: relative;
  border: 1px dashed var(--a-line);
  background: var(--a-field);
  padding: 30px 18px;
  text-align: center;
  font-size: 14px;
  cursor: pointer;
  border-radius: 2px;
}
.drop:hover,
.drop:focus-within { border-color: var(--a-ink); }
.drop input { position: absolute; inset: 0; opacity: 0; cursor: pointer; width: 100%; height: 100%; }

.error { font-size: 14px; color: var(--a-err); text-align: center; }
.submit-area { display: flex; flex-direction: column; gap: 12px; }

.enquiries {
  display: flex;
  flex-direction: column;
  gap: 8px;
  border-top: 1px solid var(--a-line);
  padding-top: 28px;
  text-align: center;
  align-items: center;
}
.enq-name { font-family: 'Cormorant Garamond', serif; font-size: 24px; font-weight: 600; letter-spacing: 0.02em; text-decoration: none; }

.signoff {
  padding: 22px 18px 4px;
  text-align: center;
  font-family: 'Pinyon Script', cursive;
  font-size: 24px;
  border-top: 1px solid var(--a-line-soft);
}
.disclaimer { margin: 0; padding: 6px 40px 18px; text-align: center; font-size: 12px; line-height: 1.6; text-wrap: pretty; }

.thanks { padding: 56px 40px 64px; text-align: center; display: flex; flex-direction: column; gap: 14px; align-items: center; }
.thanks-title { font-family: 'Pinyon Script', cursive; font-size: 52px; line-height: 1.1; }
.thanks p { font-family: 'Cormorant Garamond', serif; font-style: italic; font-size: 20px; max-width: 420px; margin: 0; text-wrap: pretty; }
.summary {
  width: 100%;
  max-width: 380px;
  border-top: 1px solid var(--a-line);
  border-bottom: 1px solid var(--a-line);
  padding: 14px 0;
  margin-top: 10px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.summary div { display: flex; justify-content: space-between; font-size: 14px; }
.summary .sum-total { font-weight: 600; border-top: 1px solid var(--a-line-soft); padding-top: 8px; }

@media (max-width: 520px) {
  .wrap { padding: 0 0 32px; }
  .head,
  .body { padding-left: 20px; padding-right: 20px; }
  .thanks { padding: 40px 20px 48px; }
  .disclaimer { padding-left: 20px; padding-right: 20px; }
  .item { flex-wrap: wrap; padding: 14px; }
  .stepper { margin-left: auto; }
  .acct { font-size: 26px; }
  .thanks-title { font-size: 42px; }
}

/* Groomsmen and bridesmaid forms: TT2020, which is wider, so most sizes come down a little */
.typed { font-family: var(--menu); line-height: 1.4; }
.typed :is(h1, .caps, .item-title, .total-amt, .acct, .btn-outline, .btn-primary, .enq-name, .closed p, .thanks p) {
  font-family: var(--menu);
  font-style: normal;
  font-weight: 400;
}
.typed h1 { font-size: 19px; line-height: 1.35; text-wrap: balance; }
.typed .caps { font-size: 14px; letter-spacing: 0.12em; }
.typed .item-title { font-size: 18px; }
.typed .total-amt { font-size: 27px; }
.typed .acct { font-size: clamp(24px, 5vw, 27px); letter-spacing: 0.04em; }
.typed .btn-outline { font-size: 13px; letter-spacing: 0.08em; }
.typed .btn-primary { letter-spacing: 0.2em; }
.typed .enq-name { font-size: 19px; letter-spacing: 0; }
.typed :is(.closed p, .thanks p) { font-size: 16px; line-height: 1.6; }
</style>
