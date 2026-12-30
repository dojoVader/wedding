<script setup>
import { ref, reactive, inject, onMounted } from 'vue'
import { adminApi, SignedOut } from '../../admin/api'

const signedOut = inject('signedOut')
const when = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })
const STATUS = {
  sent: 'Sent',
  delivered: 'Delivered',
  undelivered: 'Not delivered',
  failed: 'Failed',
  unconfirmed: 'Not confirmed',
}
const credit = new Intl.NumberFormat(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const tab = ref('log') // log | settings
const ready = ref(false) // the settings have loaded
const hasToken = ref(false)
const loadError = ref('')

// Runs a request, putting any problem in `target`. Returns whether it worked.
async function attempt(target, request) {
  target.value = ''
  try {
    await request()
    return true
  } catch (err) {
    if (err instanceof SignedOut) signedOut()
    else target.value = err.message
    return false
  }
}

// Balance
const balance = ref(null)
const balanceError = ref('')
const checking = ref(false)
async function checkBalance() {
  checking.value = true
  balance.value = null
  await attempt(balanceError, async () => { balance.value = (await adminApi('sms/balance')).balance })
  checking.value = false
}

// Message log
const log = ref(null) // { items, total, page, pages }
const logError = ref('')
const loadLog = (page = 1) => attempt(logError, async () => { log.value = await adminApi(`sms/messages?page=${page}`) })

// Settings
const form = reactive({ token: '', sender: '', senderType: 'promotional', numbers: '', textGuests: false })
const saving = ref(false)
const saved = ref(false)
const saveError = ref('')
function fill(s) {
  Object.assign(form, { token: '', sender: s.sender, senderType: s.senderType, textGuests: s.textGuests })
  form.numbers = s.notifyNumbers.map((n) => '+' + n).join('\n')
  hasToken.value = s.hasToken
  reportsTo.value = s.deliveryReports
}
async function save() {
  saving.value = true
  saved.value = false
  const { numbers, ...rest } = form
  const notifyNumbers = numbers.split(/[\n,;]+/).map((n) => n.trim()).filter(Boolean)
  saved.value = await attempt(saveError, async () =>
    fill(await adminApi('sms/settings', { method: 'PUT', body: { ...rest, notifyNumbers } })),
  )
  saving.value = false
  if (saved.value) checkBalance()
}

// Test message, to the saved numbers
const testing = ref(false)
const testError = ref('')
const testResult = ref('')
async function sendTest() {
  testing.value = true
  testResult.value = ''
  await attempt(testError, async () => {
    const results = await adminApi('sms/test', { method: 'POST' })
    const problem = results.find((r) => !['sent', 'delivered'].includes(r.status))
    if (problem) throw new Error(problem.error)
    testResult.value = `Sent to ${results.map((r) => '+' + r.destination).join(', ')}.`
  })
  testing.value = false
  loadLog()
  checkBalance()
}

// Delivery reports: KudiSMS tells this website whether each text arrived
const reportsTo = ref(null) // the website address they go to; null while off
const site = window.location.origin
const enabling = ref(false)
const enableError = ref('')
async function enableReports() {
  enabling.value = true
  await attempt(enableError, async () => {
    const s = await adminApi('sms/delivery-reports', { method: 'POST', body: { site } })
    reportsTo.value = s.deliveryReports
  })
  enabling.value = false
}

function openLog() {
  tab.value = 'log'
  loadLog()
}
function edited() {
  saved.value = false
  saveError.value = testError.value = testResult.value = ''
}

onMounted(async () => {
  loadLog()
  ready.value = await attempt(loadError, async () => fill(await adminApi('sms/settings')))
  if (!ready.value) return
  if (hasToken.value) checkBalance()
  else tab.value = 'settings'
})
</script>

<template>
  <section class="page-body">
    <header class="top">
      <h1>SMS</h1>
      <div v-if="hasToken" class="balance" aria-live="polite">
        <span class="label">SMS balance</span>
        <span v-if="balanceError" class="error">{{ balanceError }}</span>
        <strong v-else>{{ balance === null ? '…' : credit.format(balance) }}</strong>
        <button type="button" class="link" :disabled="checking" @click="checkBalance">{{ checking ? 'Checking…' : 'Refresh' }}</button>
      </div>
    </header>

    <p v-if="loadError" class="error" role="alert">{{ loadError }}</p>

    <nav class="tabs" aria-label="SMS">
      <button type="button" class="link" :class="{ active: tab === 'log' }" :aria-pressed="tab === 'log'" @click="openLog">Message log</button>
      <button type="button" class="link" :class="{ active: tab === 'settings' }" :aria-pressed="tab === 'settings'" @click="tab = 'settings'">Settings</button>
    </nav>

    <template v-if="tab === 'log'">
      <p v-if="logError" class="error" role="alert">{{ logError }}</p>
      <p v-else-if="log && !log.items.length" class="empty">No messages yet. Texts about new RSVPs will be listed here.</p>
      <div v-else-if="log" class="scroll">
        <table>
          <thead><tr><th>Date</th><th>To</th><th>Message</th><th>Status</th><th class="right">Cost</th></tr></thead>
          <tbody>
            <tr v-for="m in log.items" :key="m.id">
              <td>{{ when.format(new Date(m.createdAt)) }}</td>
              <td>+{{ m.destination }}</td>
              <td class="message">{{ m.message }}</td>
              <td class="status">
                <span :class="m.status">{{ STATUS[m.status] }}</span>
                <small v-if="m.error">{{ m.error }}</small>
              </td>
              <td class="right cost">{{ m.cost === null ? '—' : credit.format(m.cost) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <nav v-if="log && log.pages > 1" class="pager" aria-label="Pages">
        <button type="button" class="link" :disabled="log.page <= 1" @click="loadLog(log.page - 1)">← Newer</button>
        <span>Page {{ log.page }} of {{ log.pages }}</span>
        <button type="button" class="link" :disabled="log.page >= log.pages" @click="loadLog(log.page + 1)">Older →</button>
      </nav>
    </template>

    <form v-else-if="ready" class="settings" @submit.prevent="save" @input="edited">
      <p class="hint">A text is sent through KudiSMS each time a guest RSVPs.</p>
      <label>
        <span class="label">KudiSMS token</span>
        <input
          v-model="form.token"
          type="password"
          maxlength="255"
          autocomplete="off"
          :required="!hasToken"
          :placeholder="hasToken ? 'Saved. Leave blank to keep it' : ''"
        />
        <span class="hint">Your API key, from the Developers section of your KudiSMS dashboard.</span>
      </label>
      <label>
        <span class="label">Sender ID</span>
        <input v-model="form.sender" required maxlength="11" autocomplete="off" />
        <span class="hint">The name the text comes from. KudiSMS must have approved it, spelled exactly like this.</span>
      </label>
      <fieldset>
        <legend class="label">Approved as</legend>
        <label class="check"><input v-model="form.senderType" type="radio" name="senderType" value="promotional" /><span>Promotional</span></label>
        <label class="check"><input v-model="form.senderType" type="radio" name="senderType" value="corporate" /><span>Corporate</span></label>
      </fieldset>
      <label>
        <span class="label">Send new RSVPs to</span>
        <textarea v-model="form.numbers" rows="3" placeholder="0802 123 4567" inputmode="tel" />
        <span class="hint">One Nigerian mobile number per line, up to 5.</span>
      </label>
      <label class="check">
        <input v-model="form.textGuests" type="checkbox" />
        <span>Also text guests their entry code when they accept<span class="hint">Uses extra credit for each guest. Guests with a number from outside Nigeria won’t get one.</span></span>
      </label>

      <p v-if="saveError || testError" class="error" role="alert">{{ saveError || testError }}</p>
      <p v-else-if="saved || testResult" class="ok" role="status">{{ testResult || 'Settings saved.' }}</p>
      <div class="actions">
        <button type="submit" class="btn" :disabled="saving">{{ saving ? 'Saving…' : 'Save' }}</button>
        <button v-if="hasToken" type="button" class="btn outline" :disabled="testing || saving" @click="sendTest">
          {{ testing ? 'Sending…' : 'Send a test' }}
        </button>
      </div>
      <p v-if="hasToken" class="hint">The test sends the guests’ text, with a made-up pass, to the saved numbers. It uses credit.</p>
    </form>

    <section v-if="tab === 'settings' && hasToken" class="settings reports">
      <h2>Delivery reports</h2>
      <p v-if="reportsTo" class="ok" role="status">On. KudiSMS reports to {{ reportsTo }}.</p>
      <p v-else>Off. Turn these on and the message log will show whether each text was delivered.</p>
      <p v-if="enableError" class="error" role="alert">{{ enableError }}</p>
      <template v-if="reportsTo !== site">
        <div class="actions">
          <button type="button" class="btn outline" :disabled="enabling" @click="enableReports">
            {{ enabling ? 'Turning on…' : reportsTo ? 'Use this address' : 'Turn on' }}
          </button>
        </div>
        <p class="hint">KudiSMS keeps one report address per account, so this replaces any you have set there.</p>
      </template>
    </section>
  </section>
</template>

<style scoped>
.page-body { max-width: 1000px; display: flex; flex-direction: column; gap: 24px; }
.top { display: flex; align-items: center; justify-content: space-between; gap: 16px 32px; flex-wrap: wrap; }
.balance { display: flex; align-items: baseline; gap: 14px; flex-wrap: wrap; padding: 12px 18px; border: 1px solid var(--a-line); background: var(--a-paper); }
.balance strong { font-size: 22px; font-weight: 500; color: var(--a-brown); }
.tabs { display: flex; gap: 22px; border-bottom: 1px solid var(--a-line); padding-bottom: 10px; }
.tabs .link { text-decoration: none; color: var(--a-muted); }
.tabs .link.active { color: var(--a-brown); text-decoration: underline; text-underline-offset: 6px; }
td { vertical-align: top; }
.message { min-width: 260px; white-space: normal !important; overflow-wrap: anywhere; }
.status { white-space: normal !important; min-width: 130px; }
.status small { display: block; margin-top: 2px; font-size: 14px; color: var(--a-muted); }
.delivered, .ok { color: #56652c; }
.failed, .undelivered { color: var(--a-danger); }
.unconfirmed { color: #8a6414; }
.pager { display: flex; justify-content: space-between; align-items: center; gap: 16px; }
.settings { max-width: 520px; display: flex; flex-direction: column; gap: 24px; }
.hint { display: block; font-size: 15px; color: var(--a-muted); }
textarea {
  width: 100%;
  padding: 10px 12px;
  font: inherit;
  line-height: 1.6;
  color: var(--a-text);
  background: transparent;
  border: 1px solid var(--a-line-strong);
  border-radius: 0;
  resize: vertical;
}
textarea::placeholder { color: #9c9284; }
textarea:focus-visible { outline: none; border-color: var(--a-brown); box-shadow: 0 0 0 1px var(--a-brown); }
.settings .check { flex-direction: row; align-items: flex-start; gap: 12px; cursor: pointer; }
fieldset { border: 0; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 10px 28px; }
legend { padding: 0; margin-bottom: 10px; }
.reports { gap: 14px; margin-top: 16px; padding-top: 28px; border-top: 1px solid var(--a-line); }
h2 { margin: 0; font-family: inherit; font-size: 22px; font-weight: 500; text-transform: none; letter-spacing: 0; color: var(--a-brown); }
.settings .check input { flex: none; width: 18px; height: 18px; margin: 3px 0 0; accent-color: var(--a-brown); }
.actions { display: flex; flex-wrap: wrap; gap: 12px; }

/* On phones each message is a block instead of a table row, so nothing is off to the side */
@media (max-width: 700px) {
  thead { display: none; }
  table, tbody { display: block; }
  tr { display: grid; grid-template-columns: 1fr auto; gap: 6px 16px; padding: 14px 0; border-bottom: 1px solid var(--a-line); }
  tr td { padding: 0; border: 0; }
  td:first-child { font-size: 15px; color: var(--a-muted); }
  .message { grid-column: 1 / -1; min-width: 0; }
  .cost::before { content: 'Cost: '; }
}
</style>
