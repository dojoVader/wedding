<script setup>
import { ref, computed, inject, onMounted, nextTick } from 'vue'
import { adminApi, SignedOut } from '../../admin/api'

const props = defineProps({
  form: { type: String, required: true }, // guest | men | women
  title: { type: String, required: true },
})

const signedOut = inject('signedOut')

const STATUSES = [
  { value: 'new', label: 'New' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'delivered', label: 'Delivered' },
]
const statusLabel = (s) => STATUSES.find((x) => x.value === s)?.label ?? s

const orders = ref(null) // null while loading
const error = ref('')
const filter = ref('all')

const naira = (n) => '₦' + n.toLocaleString('en-NG')
const when = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })
const day = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' })
const lines = (o) => o.items.map((i) => `${i.qty} × ${i.title}`).join(', ')

const shown = computed(() => (filter.value === 'all' ? orders.value : orders.value?.filter((o) => o.status === filter.value)) ?? [])
const counts = computed(() => {
  const c = { all: orders.value?.length ?? 0 }
  for (const s of STATUSES) c[s.value] = orders.value?.filter((o) => o.status === s.value).length ?? 0
  return c
})
// How much of each item has been ordered, and the money received.
const totals = computed(() => {
  const items = new Map()
  let money = 0
  for (const o of orders.value ?? []) {
    money += o.total
    for (const i of o.items) items.set(i.title, (items.get(i.title) ?? 0) + i.qty)
  }
  return { money, items: [...items] }
})

function fail(err, target = error) {
  if (err instanceof SignedOut) return signedOut()
  target.value = err.message
}

async function load() {
  try {
    orders.value = await adminApi(`asoebi/orders?form=${props.form}`)
  } catch (err) {
    fail(err)
  }
}
onMounted(load)

// ── Order popup
const dialog = ref(null)
const open = ref(null)
const working = ref(false)
const dialogError = ref('')
const confirmingDelete = ref(false)
const proofUrl = (o) => `/api/admin/asoebi/orders/${o.id}/proof`

async function show(o) {
  open.value = o
  dialogError.value = ''
  confirmingDelete.value = false
  await nextTick()
  dialog.value.showModal()
}
function onDialogClick(e) {
  if (e.target === dialog.value) dialog.value.close()
}

async function setStatus(o, status) {
  working.value = true
  dialogError.value = ''
  try {
    const updated = await adminApi(`asoebi/orders/${o.id}`, { method: 'PATCH', body: { status } })
    Object.assign(o, updated)
  } catch (err) {
    fail(err, dialogError)
  } finally {
    working.value = false
  }
}

async function remove(o) {
  working.value = true
  dialogError.value = ''
  try {
    await adminApi(`asoebi/orders/${o.id}`, { method: 'DELETE' })
    orders.value = orders.value.filter((x) => x.id !== o.id)
    dialog.value.close()
  } catch (err) {
    fail(err, dialogError)
  } finally {
    working.value = false
  }
}
</script>

<template>
  <section class="page-body">
    <h1>{{ title }}</h1>

    <p v-if="error" class="error" role="alert">{{ error }}</p>

    <template v-else-if="orders">
      <div class="stats">
        <div><span class="label">Orders</span><strong>{{ orders.length }}</strong></div>
        <div><span class="label">Order value</span><strong>{{ naira(totals.money) }}</strong></div>
        <div v-if="totals.items.length" class="items">
          <span class="label">Ordered</span>
          <span v-for="[title, qty] in totals.items" :key="title">{{ qty }} × {{ title }}</span>
        </div>
      </div>

      <div class="toolbar">
        <div class="filters" role="group" aria-label="Show">
          <button type="button" :class="{ active: filter === 'all' }" @click="filter = 'all'">All ({{ counts.all }})</button>
          <button
            v-for="s in STATUSES"
            :key="s.value"
            type="button"
            :class="{ active: filter === s.value }"
            @click="filter = s.value"
          >{{ s.label }} ({{ counts[s.value] }})</button>
        </div>
      </div>

      <p v-if="!orders.length" class="empty">No orders yet. They appear here as people fill in the form.</p>
      <p v-else-if="!shown.length" class="empty">No {{ statusLabel(filter).toLowerCase() }} orders.</p>
      <div v-else class="scroll">
        <table>
          <thead>
            <tr><th>Date</th><th>Name</th><th>Order</th><th class="right">Total</th><th>Status</th></tr>
          </thead>
          <tbody>
            <tr v-for="o in shown" :key="o.id" class="clickable" @click="show(o)">
              <td>{{ day.format(new Date(o.createdAt)) }}</td>
              <td><button type="button" class="link name-link" @click.stop="show(o)">{{ o.name }}</button></td>
              <td class="order-lines">{{ lines(o) }}</td>
              <td class="right">{{ naira(o.total) }}</td>
              <td><span class="status" :class="o.status">{{ statusLabel(o.status) }}</span></td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>

    <dialog ref="dialog" class="order-dialog" aria-labelledby="order-title" @click="onDialogClick">
      <div v-if="open" class="box">
        <header>
          <p class="label">Order · {{ when.format(new Date(open.createdAt)) }}</p>
          <h2 id="order-title">{{ open.name }}</h2>
        </header>

        <dl>
          <div><dt>Phone</dt><dd><a :href="`https://wa.me/${open.phone.slice(1)}`" target="_blank" rel="noopener">{{ open.phone }}</a></dd></div>
          <div>
            <dt>Email</dt>
            <dd><a v-if="open.email" :href="`mailto:${open.email}`">{{ open.email }}</a><span v-else class="none">Not given</span></dd>
          </div>
          <div>
            <dt>Delivery</dt>
            <dd class="address">{{ open.deliveryAddress || '' }}<span v-if="!open.deliveryAddress" class="none">No address given</span></dd>
          </div>
          <div>
            <dt>Order</dt>
            <dd>
              <span v-for="i in open.items" :key="i.id" class="line">
                <span>{{ i.qty }} × {{ i.title }}</span><span>{{ naira(i.qty * i.price) }}</span>
              </span>
              <span class="line total"><span>Total</span><span>{{ naira(open.total) }}</span></span>
            </dd>
          </div>
          <div>
            <dt>Payment</dt>
            <dd>
              <a :href="proofUrl(open)" target="_blank" rel="noopener" class="proof">
                <img v-if="open.proofType.startsWith('image/')" :src="proofUrl(open)" alt="Proof of payment" />
                <span>Open proof of payment{{ open.proofType === 'application/pdf' ? ' (PDF)' : '' }} ↗</span>
              </a>
            </dd>
          </div>
          <div>
            <dt>Status</dt>
            <dd class="status-pick" role="group" aria-label="Status">
              <button
                v-for="s in STATUSES"
                :key="s.value"
                type="button"
                :class="{ active: open.status === s.value }"
                :aria-pressed="open.status === s.value"
                :disabled="working"
                @click="setStatus(open, s.value)"
              >{{ s.label }}</button>
            </dd>
          </div>
        </dl>

        <p v-if="dialogError" class="error" role="alert">{{ dialogError }}</p>

        <div v-if="confirmingDelete" class="confirm" role="alert">
          <span>Delete {{ open.name }}’s order and its proof of payment? This can’t be undone.</span>
          <span class="actions">
            <button type="button" class="btn danger" :disabled="working" @click="remove(open)">{{ working ? 'Deleting…' : 'Yes, delete' }}</button>
            <button type="button" class="btn outline" :disabled="working" @click="confirmingDelete = false">Cancel</button>
          </span>
        </div>
        <div v-else class="actions spread">
          <button type="button" class="link danger" @click="confirmingDelete = true">Delete order</button>
          <form method="dialog"><button class="btn">Close</button></form>
        </div>
      </div>
    </dialog>
  </section>
</template>

<style scoped>
.page-body { max-width: 1000px; display: flex; flex-direction: column; gap: 24px; }
h1 { margin-bottom: 10px; }
.stats { display: flex; flex-wrap: wrap; gap: 16px 48px; padding-bottom: 22px; border-bottom: 1px solid var(--a-line); }
.stats > div { display: flex; flex-direction: column; gap: 6px; }
.stats strong { font-size: 28px; font-weight: 500; color: var(--a-brown); line-height: 1.1; }
.stats .items span:not(.label) { font-size: 15px; }
.toolbar { border-bottom: 1px solid var(--a-line); padding-bottom: 10px; }
.filters { display: flex; flex-wrap: wrap; gap: 22px; }
.filters button { padding: 0; font: inherit; color: var(--a-muted); background: none; border: 0; cursor: pointer; }
.filters button:hover { color: var(--a-brown); }
.filters button.active { color: var(--a-brown); text-decoration: underline; text-underline-offset: 6px; }
.clickable { cursor: pointer; }
.name-link { text-decoration: none; font-weight: 500; text-align: left; }
.name-link:hover { text-decoration: underline; }
.order-lines { white-space: normal; min-width: 220px; color: var(--a-muted); font-size: 15px; }
.status { font-size: 12px; letter-spacing: 0.16em; text-transform: uppercase; padding: 4px 9px; border: 1px solid var(--a-line-strong); }
.status.new { background: var(--a-brown); border-color: var(--a-brown); color: var(--cream); }
.status.delivered { color: var(--a-muted); border-color: var(--a-line); }

.order-dialog {
  width: min(520px, calc(100vw - 32px));
  max-height: calc(100dvh - 48px);
  padding: 0;
  border: 1px solid var(--a-line-strong);
  border-radius: 0;
  background: var(--cream);
  color: var(--a-text);
  box-shadow: 0 18px 50px rgba(50, 35, 20, 0.25);
}
.order-dialog::backdrop { background: rgba(40, 28, 16, 0.45); }
.box { padding: 28px 30px 26px; display: flex; flex-direction: column; gap: 22px; }
h2 { margin: 6px 0 0; font-weight: 500; font-size: 28px; line-height: 1.2; color: var(--a-brown); overflow-wrap: anywhere; }
dl { margin: 0; display: flex; flex-direction: column; }
dl > div { display: grid; grid-template-columns: 96px 1fr; gap: 12px; padding: 10px 0; border-bottom: 1px solid var(--a-line); }
dl > div:first-child { border-top: 1px solid var(--a-line); }
dt { font-size: 11.5px; letter-spacing: 0.2em; text-transform: uppercase; color: var(--a-muted); padding-top: 3px; }
dd { margin: 0; overflow-wrap: anywhere; min-width: 0; }
.address { white-space: pre-line; }
.none { color: var(--a-muted); }
.line { display: flex; justify-content: space-between; gap: 12px; }
.line.total { margin-top: 6px; padding-top: 6px; border-top: 1px dashed var(--a-line); font-weight: 500; }
.proof { display: inline-flex; flex-direction: column; gap: 8px; }
.proof img { max-width: 100%; max-height: 220px; object-fit: contain; align-self: flex-start; border: 1px solid var(--a-line); background: #fff; }
.status-pick { display: flex; flex-wrap: wrap; gap: 8px; }
.status-pick button {
  padding: 6px 12px;
  font: inherit;
  font-size: 14px;
  color: var(--a-brown);
  background: transparent;
  border: 1px solid var(--a-line-strong);
  cursor: pointer;
}
.status-pick button:not(:disabled):hover { background: rgba(89, 64, 43, 0.1); }
.status-pick button.active { background: var(--a-brown); border-color: var(--a-brown); color: var(--cream); }
.status-pick button.active:not(:disabled):hover { background: var(--a-brown-dark); }
.status-pick button:disabled { cursor: wait; }
.actions { display: flex; gap: 10px; justify-content: flex-end; }
.actions.spread { justify-content: space-between; align-items: center; }
.confirm { display: flex; flex-direction: column; gap: 12px; padding: 14px 16px; border: 1px solid #c9a39b; background: #fbf3f0; }
</style>
