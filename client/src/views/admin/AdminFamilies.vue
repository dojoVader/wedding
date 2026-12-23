<script setup>
import { ref, reactive, inject, onMounted } from 'vue'
import { adminApi, SignedOut } from '../../admin/api'

const signedOut = inject('signedOut')

const families = ref(null) // null while loading
const error = ref('')
const form = reactive({ name: '', ticketCount: 2 })
const adding = ref(false)
const addError = ref('')
const added = ref(null) // id of the family just added, to highlight it

function fail(err, target) {
  if (err instanceof SignedOut) return signedOut()
  target.value = err.message
}

async function load() {
  try {
    families.value = await adminApi('families')
  } catch (err) {
    fail(err, error)
  }
}
onMounted(load)

async function add() {
  adding.value = true
  addError.value = ''
  try {
    const family = await adminApi('families', {
      method: 'POST',
      body: { name: form.name, ticketCount: Number(form.ticketCount) },
    })
    form.name = ''
    added.value = family.id
    await load()
  } catch (err) {
    fail(err, addError)
  } finally {
    adding.value = false
  }
}
</script>

<template>
  <section class="page-body">
    <h1>Family Invitations</h1>

    <form class="add" @submit.prevent="add" @input="addError = ''">
      <label class="name">
        <span class="label">Family name</span>
        <input v-model="form.name" placeholder="e.g. Okafor" required maxlength="100" />
      </label>
      <label class="count">
        <span class="label">Invitations</span>
        <input v-model="form.ticketCount" class="boxed" type="number" min="1" step="1" required />
      </label>
      <button type="submit" class="btn" :disabled="adding">{{ adding ? 'Adding…' : 'Add' }}</button>
    </form>
    <p v-if="addError" class="error" role="alert">{{ addError }}</p>

    <hr class="rule" />

    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <p v-else-if="families && !families.length" class="empty">No families yet. Add the first one above.</p>
    <div v-else-if="families" class="scroll">
      <table>
        <thead>
          <tr><th>Family</th><th>Prefix</th><th>Claimed</th><th class="wide-only"></th></tr>
        </thead>
        <tbody>
          <tr v-for="f in families" :key="f.id" :class="{ added: added === f.id }">
            <td><RouterLink :to="`/admin/families/${f.id}`" class="name-link">{{ f.name }}</RouterLink></td>
            <td class="mono">{{ f.prefix }}</td>
            <td>{{ f.claimed }} of {{ f.ticketCount }}</td>
            <td class="right wide-only"><RouterLink :to="`/admin/families/${f.id}`">Show tickets →</RouterLink></td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<style scoped>
.page-body { max-width: 888px; display: flex; flex-direction: column; gap: 24px; }
h1 { margin-bottom: 10px; }
.add { display: grid; grid-template-columns: 1fr 108px auto; gap: 16px; align-items: end; }
.rule { margin-top: 0; }
.name-link { text-decoration: none; font-weight: 500; }
.name-link:hover { text-decoration: underline; }
.added { animation: flash 2.4s ease-out; }
@keyframes flash {
  from { background: rgba(89, 64, 43, 0.12); }
  to { background: transparent; }
}
@media (max-width: 620px) {
  .add { grid-template-columns: 1fr 100px; }
  .add .btn { grid-column: 1 / -1; }
  .wide-only { display: none; }
}
</style>
