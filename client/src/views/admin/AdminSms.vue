<script setup>
import { ref, reactive, inject, onMounted } from 'vue'
import { adminApi, SignedOut } from '../../admin/api'

const signedOut = inject('signedOut')
const when = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })
const STATUS = { sent: 'Sent', failed: 'Failed', unconfirmed: 'Not confirmed' }

const tab = ref('log') // log | settings
const ready = ref(false) // the settings have loaded
const hasPassword = ref(false)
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
const form = reactive({ username: '', password: '', sender: '', numbers: '', textGuests: false })
const saving = ref(false)
const saved = ref(false)
const saveError = ref('')
function fill(s) {
  Object.assign(form, { username: s.username, password: '', sender: s.sender, textGuests: s.textGuests })
  form.numbers = s.notifyNumbers.map((n) => '+' + n).join('\n')
  hasPassword.value = s.hasPassword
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
    const problem = results.find((r) => r.status !== 'sent')
    if (problem) throw new Error(problem.error)
    testResult.value = `Sent to ${results.map((r) => '+' + r.destination).join(', ')}.`
  })
  testing.value = false
  loadLog()
  checkBalance()
}
function edited() {
  saved.value = false
  saveError.value = testError.value = testResult.value = ''
}

onMounted(async () => {
  loadLog()
  ready.value = await attempt(loadError, async () => fill(await adminApi('sms/settings')))
  if (!ready.value) return
  if (hasPassword.value) checkBalance()
  else tab.value = 'settings'
})
</script>

<template>
  <section class="page-body">
    <header class="top">
      <h1>SMS</h1>
      <div v-if="hasPassword" class="balance" aria-live="polite">
        <span class="label">SMS balance</span>
        <span v-if="balanceError" class="error">{{ balanceError }}</span>
        <strong v-else>{{ balance === null ? '…' : balance.toLocaleString() + (balance === 1 ? ' unit' : ' units') }}</strong>
        <button type="button" class="link" :disabled="checking" @click="checkBalance">{{ checking ? 'Checking…' : 'Refresh' }}</button>
      </div>
    </header>

    <p v-if="loadError" class="error" role="alert">{{ loadError }}</p>

    <nav class="tabs" aria-label="SMS">
      <button type="button" class="link" :class="{ active: tab === 'log' }" :aria-pressed="tab === 'log'" @click="tab = 'log'">Message log</button>
      <button type="button" class="link" :class="{ active: tab === 'settings' }" :aria-pressed="tab === 'settings'" @click="tab = 'settings'">Settings</button>
    </nav>

    <template v-if="tab === 'log'">
      <p v-if="logError" class="error" role="alert">{{ logError }}</p>
      <p v-else-if="log && !log.items.length" class="empty">No messages yet. Texts about new RSVPs will be listed here.</p>
      <div v-else-if="log" class="scroll">
        <table>
          <thead><tr><th>Date</th><th>To</th><th>Message</th><th>Status</th><th class="right">Units</th></tr></thead>
          <tbody>
            <tr v-for="m in log.items" :key="m.id">
              <td>{{ when.format(new Date(m.createdAt)) }}</td>
              <td>+{{ m.destination }}</td>
              <td class="message">{{ m.message }}</td>
              <td class="status">
                <span :class="m.status">{{ STATUS[m.status] }}</span>
                <small v-if="m.error">{{ m.error }}</small>
              </td>
              <td class="right units">{{ m.units ?? '—' }}</td>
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
      <p class="hint">Enter your SuperTextNG account details. A text is sent each time a guest RSVPs.</p>
      <label>
        <span class="label">SuperTextNG username</span>
        <input v-model="form.username" required maxlength="100" autocomplete="off" autocapitalize="none" spellcheck="false" />
      </label>
      <label>
        <span class="label">SuperTextNG password</span>
        <input
          v-model="form.password"
          type="password"
          maxlength="200"
          autocomplete="new-password"
          :required="!hasPassword"
          :placeholder="hasPassword ? 'Saved. Leave blank to keep it' : ''"
        />
      </label>
      <label>
        <span class="label">Sender name</span>
        <input v-model="form.sender" required maxlength="11" autocomplete="off" />
        <span class="hint">The name the text comes from. At most 11 characters.</span>
      </label>
      <label>
        <span class="label">Send new RSVPs to</span>
        <textarea v-model="form.numbers" rows="3" placeholder="0802 123 4567" inputmode="tel" />
        <span class="hint">One phone number per line, up to 5. Outside Nigeria, start with + and the country code.</span>
      </label>
      <label class="check">
        <input v-model="form.textGuests" type="checkbox" />
        <span>Also text guests their entry code when they accept<span class="hint">Uses extra SMS credit for each guest.</span></span>
      </label>

      <p v-if="saveError || testError" class="error" role="alert">{{ saveError || testError }}</p>
      <p v-else-if="saved || testResult" class="ok" role="status">{{ testResult || 'Settings saved.' }}</p>
      <div class="actions">
        <button type="submit" class="btn" :disabled="saving">{{ saving ? 'Saving…' : 'Save' }}</button>
        <button v-if="hasPassword" type="button" class="btn outline" :disabled="testing || saving" @click="sendTest">
          {{ testing ? 'Sending…' : 'Send a test' }}
        </button>
      </div>
      <p v-if="hasPassword" class="hint">The test goes to the saved numbers and uses SMS credit.</p>
    </form>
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
.sent, .ok { color: #56652c; }
.failed { color: var(--a-danger); }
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
  .units::before { content: 'Units: '; }
}
</style>
