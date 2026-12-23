<script setup>
import { ref, watch, nextTick } from 'vue'
import { adminApi, SignedOut } from '../../admin/api'

// Popup with the RSVP details of the guest who claimed a ticket.
// `ticket` opens it; setting it back to null (or closing the popup) closes it.
const props = defineProps({ ticket: Object })
const emit = defineEmits(['close', 'signed-out'])

const dialog = ref(null)
const guest = ref(null)
const error = ref('')

const fmt = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })

watch(
  () => props.ticket,
  async (t) => {
    if (!t) return dialog.value?.open && dialog.value.close()
    guest.value = null
    error.value = ''
    await nextTick()
    if (!dialog.value.open) dialog.value.showModal()
    try {
      const g = await adminApi(`tickets/${t.id}/guest`)
      if (props.ticket?.id === t.id) guest.value = g
    } catch (err) {
      if (err instanceof SignedOut) return emit('signed-out')
      error.value = err.message
    }
  },
)

// Clicking the dimmed area around the popup closes it.
function onClick(e) {
  if (e.target === dialog.value) dialog.value.close()
}
</script>

<template>
  <dialog ref="dialog" class="guest-dialog" aria-labelledby="guest-title" @close="emit('close')" @click="onClick">
    <div class="box">
      <header>
        <p class="label">Ticket #{{ ticket?.number }} · <span class="mono">{{ ticket?.code }}</span></p>
        <h2 id="guest-title">{{ guest?.name ?? ticket?.guestName }}</h2>
      </header>

      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <p v-else-if="!guest" class="loading">Loading…</p>
      <dl v-else>
        <div><dt>Family</dt><dd>{{ guest.family }}</dd></div>
        <div>
          <dt>Phone</dt>
          <dd><a :href="`tel:${guest.phone}`">{{ guest.phone }}</a></dd>
        </div>
        <div>
          <dt>Email</dt>
          <dd>
            <a v-if="guest.email" :href="`mailto:${guest.email}`">{{ guest.email }}</a>
            <span v-else class="none">Not given</span>
          </dd>
        </div>
        <div><dt>Attending</dt><dd>{{ guest.attending ? 'Yes' : 'No' }}</dd></div>
        <div><dt>RSVP’d</dt><dd>{{ fmt.format(new Date(guest.createdAt)) }}</dd></div>
      </dl>

      <form method="dialog" class="actions">
        <button class="btn" autofocus>Close</button>
      </form>
    </div>
  </dialog>
</template>

<style scoped>
.guest-dialog {
  width: min(440px, calc(100vw - 32px));
  padding: 0;
  border: 1px solid var(--a-line-strong);
  border-radius: 0;
  background: var(--cream);
  color: var(--a-text);
  box-shadow: 0 18px 50px rgba(50, 35, 20, 0.25);
}
.guest-dialog::backdrop { background: rgba(40, 28, 16, 0.45); }
.box { padding: 28px 30px 26px; display: flex; flex-direction: column; gap: 22px; }
h2 {
  margin: 6px 0 0;
  font-family: 'Alegreya Sans', sans-serif;
  font-weight: 500;
  font-size: 28px;
  line-height: 1.2;
  color: var(--a-brown);
  overflow-wrap: anywhere;
}
dl { margin: 0; display: flex; flex-direction: column; }
dl > div {
  display: grid;
  grid-template-columns: 96px 1fr;
  gap: 12px;
  padding: 10px 0;
  border-bottom: 1px solid var(--a-line);
}
dl > div:first-child { border-top: 1px solid var(--a-line); }
dt { font-size: 11.5px; letter-spacing: 0.2em; text-transform: uppercase; color: var(--a-muted); padding-top: 3px; }
dd { margin: 0; overflow-wrap: anywhere; }
.none, .loading { color: var(--a-muted); }
.actions { display: flex; justify-content: flex-end; }
</style>
