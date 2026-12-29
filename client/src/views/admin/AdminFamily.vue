<script setup>
import { ref, computed, watch, inject, nextTick, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { adminApi, SignedOut } from '../../admin/api'
import GuestDialog from './GuestDialog.vue'

const PAGE_SIZE = 100
const STATUSES = [
  { value: 'all', label: 'All' },
  { value: 'claimed', label: 'Claimed' },
  { value: 'free', label: 'Free' },
]

const route = useRoute()
const router = useRouter()
const signedOut = inject('signedOut')

const family = ref(null)
const page = ref(null) // { items, total, page, limit, pages }
const loading = ref(true)
const error = ref('')
const notFound = ref(false)

// The page number and filter live in the address, so links, reloads and Back work.
const id = computed(() => Number(route.params.id))
const status = computed(() => (STATUSES.some((s) => s.value === route.query.status) ? route.query.status : 'all'))
const pageNo = computed(() => Math.max(1, parseInt(route.query.page, 10) || 1))
const searchQuery = computed(() => (typeof route.query.q === 'string' ? route.query.q : ''))
const counts = computed(() =>
  family.value
    ? { all: family.value.ticketCount, claimed: family.value.claimed, free: family.value.ticketCount - family.value.claimed }
    : {},
)
const range = computed(() => {
  if (!page.value?.items.length) return ''
  const from = (page.value.page - 1) * page.value.limit + 1
  return `${from}–${from + page.value.items.length - 1} of ${page.value.total}`
})
const to = (query) => ({ path: route.path, query: { ...route.query, ...query } })

function fail(err) {
  // Signed out: the admin layout shows the sign-in form, then this page again.
  if (err instanceof SignedOut) return signedOut()
  if (err.message === 'Family not found.') notFound.value = true
  error.value = err.message
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const query = new URLSearchParams({ page: pageNo.value, limit: PAGE_SIZE, status: status.value, q: searchQuery.value })
    ;[family.value, page.value] = await Promise.all([
      adminApi(`families/${id.value}`),
      adminApi(`families/${id.value}/tickets?${query}`),
    ])
    // Past the last page (e.g. after unclaiming the only ticket on it): show the last one.
    if (pageNo.value > page.value.pages) router.replace(to({ page: page.value.pages }))
  } catch (err) {
    fail(err)
  } finally {
    loading.value = false
  }
}
watch(() => route.fullPath, () => route.params.id && load(), { immediate: true })

// Search box: updates the address (and so the list) shortly after typing stops.
// replace, not push, so Back doesn't step through every letter typed.
const search = ref(searchQuery.value)
let searchTimer
watch(search, (v) => {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    if (v.trim() !== searchQuery.value) router.replace(to({ q: v.trim() || undefined, page: undefined }))
  }, 300)
})
// Keep the box in step when the address changes another way (e.g. Back).
watch(searchQuery, (v) => {
  if (v !== search.value.trim()) search.value = v
})
onBeforeUnmount(() => clearTimeout(searchTimer))

// Unclaiming and deleting ask for a second click on the page itself first.
const confirming = ref(null) // { id, action: 'unclaim' | 'delete' } for a ticket, or 'family'
const working = ref(false)
const isConfirming = (t, action) => confirming.value?.id === t.id && confirming.value.action === action

async function run(request, after = load) {
  working.value = true
  error.value = ''
  try {
    await request()
    confirming.value = null
    await after()
  } catch (err) {
    fail(err)
  } finally {
    working.value = false
  }
}

// Editing the family's name in place of the heading.
const editing = ref(false)
const newName = ref('')
const renameError = ref('')
const nameInput = ref(null)

async function startRename() {
  newName.value = family.value.name
  renameError.value = ''
  confirming.value = null
  editing.value = true
  await nextTick()
  nameInput.value?.select()
}
async function rename() {
  working.value = true
  renameError.value = ''
  try {
    family.value = await adminApi(`families/${id.value}`, { method: 'PATCH', body: { name: newName.value } })
    editing.value = false
  } catch (err) {
    if (err instanceof SignedOut) return signedOut()
    renameError.value = err.message
  } finally {
    working.value = false
  }
}

// The ticket whose guest is shown in the popup.
const viewing = ref(null)

const unclaim = (t) => run(() => adminApi(`tickets/${t.id}/unclaim`, { method: 'POST' }))
const deleteTicket = (t) => run(() => adminApi(`tickets/${t.id}`, { method: 'DELETE' }))
const deleteFamily = () =>
  run(
    () => adminApi(`families/${id.value}`, { method: 'DELETE' }),
    () => router.push('/admin'),
  )
</script>

<template>
  <section class="page-body">
      <RouterLink to="/admin" class="back">← All families</RouterLink>

      <p v-if="notFound" class="empty">This family doesn’t exist. It may have been removed.</p>

      <template v-else-if="family">
        <header class="top">
          <div>
            <form v-if="editing" class="rename" @submit.prevent="rename" @input="renameError = ''">
              <label>
                <span class="label">Family name</span>
                <input ref="nameInput" v-model="newName" required maxlength="100" autocomplete="off" @keydown.esc="editing = false" />
              </label>
              <button type="submit" class="btn" :disabled="working">{{ working ? 'Saving…' : 'Save' }}</button>
              <button type="button" class="btn outline" :disabled="working" @click="editing = false">Cancel</button>
              <p v-if="renameError" class="error" role="alert">{{ renameError }}</p>
            </form>
            <div v-else class="title">
              <h1>{{ family.name }}</h1>
              <button type="button" class="link" @click="startRename">Edit name</button>
            </div>
            <p class="meta">
              Prefix <span class="mono">{{ family.prefix }}</span> · {{ family.claimed }} of {{ family.ticketCount }} tickets claimed
            </p>
          </div>
          <div v-if="confirming === 'family'" class="confirm family-confirm" role="alert">
            <span>
              Delete {{ family.name }} with all {{ family.ticketCount }} tickets and every RSVP made for it?
              <template v-if="family.claimed"> {{ family.claimed }} {{ family.claimed === 1 ? 'guest' : 'guests' }} will lose their ticket.</template>
              This can’t be undone.
            </span>
            <span class="actions">
              <button type="button" class="btn danger" :disabled="working" @click="deleteFamily">
                {{ working ? 'Deleting…' : 'Yes, delete family' }}
              </button>
              <button type="button" class="btn outline" :disabled="working" @click="confirming = null">Cancel</button>
            </span>
          </div>
          <button v-else-if="!editing" type="button" class="btn outline danger" @click="confirming = 'family'">Delete family</button>
        </header>

        <div class="toolbar">
        <nav class="filters" aria-label="Show tickets">
          <RouterLink
            v-for="s in STATUSES"
            :key="s.value"
            :to="to({ status: s.value === 'all' ? undefined : s.value, page: undefined })"
            :class="{ active: status === s.value }"
            :aria-current="status === s.value ? 'page' : undefined"
          >{{ s.label }} ({{ counts[s.value] }})</RouterLink>
        </nav>
        <label class="search">
          <span class="visually-hidden">Search tickets</span>
          <input
            v-model="search"
            type="search"
            placeholder="Search code or guest name"
            maxlength="100"
            autocomplete="off"
            @keydown.esc="search = ''"
          />
        </label>
        </div>

        <p v-if="error" class="error" role="alert">{{ error }}</p>

        <p v-if="page && !page.items.length" class="empty">
          <template v-if="searchQuery">No {{ status === 'all' ? '' : status + ' ' }}tickets match “{{ searchQuery }}”.</template>
          <template v-else>
            {{ status === 'claimed' ? 'No tickets claimed yet.' : status === 'free' ? 'Every ticket is claimed.' : 'No tickets.' }}
          </template>
        </p>
        <div v-else-if="page" class="scroll" :class="{ dim: loading }">
          <p v-if="searchQuery" class="found">
            {{ page.total }} {{ page.total === 1 ? 'ticket matches' : 'tickets match' }} “{{ searchQuery }}”
          </p>
          <table>
            <thead><tr><th>#</th><th>Code</th><th>Guest</th><th></th></tr></thead>
            <tbody>
              <tr v-for="t in page.items" :key="t.id" :class="{ free: !t.claimed }">
                <td>{{ t.number }}</td>
                <td class="mono">{{ t.code }}</td>
                <td>
                  <button v-if="t.claimed" type="button" class="link guest-link" @click="viewing = t">{{ t.guestName }}</button>
                  <template v-else>—</template>
                </td>
                <td class="right">
                  <span v-if="isConfirming(t, 'unclaim')" class="confirm">
                    Remove {{ t.guestName }}’s RSVP and give this ticket a new code?
                    <button type="button" class="link danger" :disabled="working" @click="unclaim(t)">
                      {{ working ? 'Unclaiming…' : 'Yes, unclaim' }}
                    </button>
                    <button type="button" class="link" :disabled="working" @click="confirming = null">Cancel</button>
                  </span>
                  <span v-else-if="isConfirming(t, 'delete')" class="confirm">
                    <template v-if="t.claimed">Delete ticket #{{ t.number }} and {{ t.guestName }}’s RSVP?</template>
                    <template v-else>Delete ticket #{{ t.number }}? The family will have {{ family.ticketCount - 1 }} tickets.</template>
                    <button type="button" class="link danger" :disabled="working" @click="deleteTicket(t)">
                      {{ working ? 'Deleting…' : 'Yes, delete' }}
                    </button>
                    <button type="button" class="link" :disabled="working" @click="confirming = null">Cancel</button>
                  </span>
                  <span v-else class="row-actions">
                    <button v-if="t.claimed" type="button" class="link" @click="viewing = t">View guest</button>
                    <button v-if="t.claimed" type="button" class="link" @click="confirming = { id: t.id, action: 'unclaim' }">
                      Unclaim
                    </button>
                    <button
                      v-if="family.ticketCount > 1"
                      type="button"
                      class="link danger"
                      @click="confirming = { id: t.id, action: 'delete' }"
                    >Delete</button>
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <nav v-if="page && page.pages > 1" class="pager" aria-label="Pages">
          <RouterLink v-if="page.page > 1" :to="to({ page: page.page - 1 })">← Previous</RouterLink>
          <span v-else />
          <span>Page {{ page.page }} of {{ page.pages }} · tickets {{ range }}</span>
          <RouterLink v-if="page.page < page.pages" :to="to({ page: page.page + 1 })">Next →</RouterLink>
          <span v-else />
        </nav>
      </template>

      <p v-else-if="error" class="error" role="alert">{{ error }}</p>

      <GuestDialog :ticket="viewing" @close="viewing = null" @signed-out="signedOut" />
  </section>
</template>

<style scoped>
.page-body { max-width: 1000px; display: flex; flex-direction: column; gap: 24px; }
.back { align-self: flex-start; }
.top { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
.top > :first-child { min-width: 0; }
.title { display: flex; align-items: baseline; gap: 6px 18px; flex-wrap: wrap; }
.title h1 { overflow-wrap: anywhere; }
.rename { width: 540px; max-width: 100%; display: flex; align-items: flex-end; gap: 12px; flex-wrap: wrap; }
.rename label { flex: 1 1 220px; }
.rename .error { flex-basis: 100%; }
.meta { margin-top: 8px; color: var(--a-muted); }
.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px 24px;
  flex-wrap: wrap;
  border-bottom: 1px solid var(--a-line);
  padding-bottom: 10px;
}
.filters { display: flex; gap: 22px; }
.search { flex: 0 1 300px; }
.search input { height: 40px; }
.found { font-size: 15px; margin-bottom: 10px; color: var(--a-muted); }
.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
.filters a { text-decoration: none; }
.filters a { color: var(--a-muted); }
.filters a:hover { color: var(--a-brown); }
.filters a.active { color: var(--a-brown); text-decoration: underline; text-underline-offset: 6px; }
.dim { opacity: 0.55; transition: opacity 0.2s; }
.free td { color: var(--a-muted); }
.confirm { display: inline-flex; gap: 14px; align-items: baseline; white-space: normal; text-align: right; }
.row-actions { display: inline-flex; gap: 18px; }
.guest-link { text-decoration: none; text-align: left; }
.guest-link:hover { text-decoration: underline; }
.family-confirm {
  max-width: 460px;
  flex-direction: column;
  align-items: flex-end;
  gap: 12px;
  padding: 14px 16px;
  border: 1px solid #c9a39b;
  background: #fbf3f0;
  text-align: right;
}
.family-confirm .actions { display: flex; gap: 10px; }
.pager { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 16px; }
.pager > :last-child { justify-self: end; }
</style>
