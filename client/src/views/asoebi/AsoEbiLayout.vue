<script setup>
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { useRoute } from 'vue-router'

const OFFLINE = 'We couldn’t reach the server. Please check your connection and try again.'

const route = useRoute()
// The Groomsmen and Bridesmaid pages each need their own password. meta.password says
// which form a page is ('men' or 'women'); the General page has none.
const form = computed(() => route.meta.password)
const loading = ref(true)
const unlocked = reactive({ men: false, women: false })
const password = ref('')
const error = ref('')
const checking = ref(false)

watch(() => route.path, () => {
  password.value = ''
  error.value = ''
})

onMounted(async () => {
  loadFonts()
  try {
    const res = await fetch('/api/asoebi/access')
    if (res.ok) Object.assign(unlocked, await res.json())
  } catch {
    // Treated as locked; entering the password will say if the server can't be reached.
  } finally {
    loading.value = false
  }
})

async function unlock() {
  if (!password.value) return (error.value = 'Please enter the password.')
  const opening = form.value // they may switch pages before the answer comes
  checking.value = true
  error.value = ''
  try {
    const res = await fetch('/api/asoebi/access', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ form: opening, password: password.value }),
    })
    if (res.ok) {
      unlocked[opening] = true
      if (form.value === opening) password.value = ''
      return
    }
    const data = await res.json().catch(() => null)
    if (form.value !== opening) return
    // 401 is a wrong password, 429 too many tries; anything else isn't the guest's doing.
    error.value = [401, 429].includes(res.status) && data?.message ? data.message : OFFLINE
  } catch {
    error.value = OFFLINE
  } finally {
    checking.value = false
  }
}

// Fonts used by the Aso Ebi pages only.
function loadFonts() {
  const id = 'asoebi-fonts'
  if (document.getElementById(id)) return
  const link = document.createElement('link')
  link.id = id
  link.rel = 'stylesheet'
  link.href =
    'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400&family=Lora:wght@400;500&display=swap'
  document.head.appendChild(link)
}
</script>

<template>
  <div class="asoebi-pages">
    <nav class="tabs" aria-label="Aso Ebi">
      <RouterLink class="button-link" to="/aso-ebi">General</RouterLink>
      <RouterLink class="button-link" to="/aso-ebi/men">Groomsmen</RouterLink>
      <RouterLink class="button-link" to="/aso-ebi/women">Bridesmaid</RouterLink>
    </nav>

    <!-- Keyed, so the two password forms (one component) each load their own details -->
    <RouterView
      v-if="!form || unlocked[form]"
      :key="route.path"
      v-slot="{ Component }"
    >
      <component :is="Component" v-on="form ? { locked: () => (unlocked[form] = false) } : {}" />
    </RouterView>

    <div v-else-if="!loading" class="card">
      <h1>{{ route.name }}</h1>
      <form novalidate @submit.prevent="unlock">
        <label class="field">
          <span>Enter the password you were given to continue</span>
          <input
            v-model="password"
            type="password"
            autocomplete="current-password"
            :aria-invalid="!!error"
            @input="error = ''"
          />
        </label>
        <div v-if="error" class="error" role="alert">{{ error }}</div>
        <button type="submit" :disabled="checking">{{ checking ? 'Checking…' : 'Continue' }}</button>
      </form>
    </div>
  </div>
</template>

<style scoped src="./card.css"></style>
<style scoped>
.asoebi-pages {
  --a-ink: #4f5a2c;
  --a-card: #fbf8f1;
  --a-field: #fffdf7;
  --a-line: #d9d5c3;
  --a-err: #9a3b2e;
  min-height: 100vh;
  font-family: 'Lora', Georgia, serif;
  color: var(--a-ink);
}

.tabs { display: flex; justify-content: center; gap: 12px; padding-top: 32px; }
.tabs a,
button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 48px;
  min-width: 130px;
  padding: 0 20px;
  border: 1px solid var(--a-ink);
  border-radius: 2px;
  background: transparent;
  color: var(--a-ink);
  font-family: 'Cormorant Garamond', serif;
  font-size: 16px;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  text-decoration: none;
  cursor: pointer;
}
.tabs a.router-link-exact-active,
button { background: var(--a-ink); color: var(--a-card); }
@media (hover: hover) { .tabs a:not(.router-link-exact-active):hover { background: rgba(0, 0, 0, 0.12); } }
button:disabled { opacity: 0.6; cursor: default; }

.field { display: flex; flex-direction: column; gap: 8px; font-size: 14px; }
.field input {
  width: 100%;
  padding: 13px 14px;
  border: 1px solid var(--a-line);
  border-radius: 2px;
  background: var(--a-field);
  color: var(--a-ink);
  font: inherit;
  font-size: 16px;
  outline: none;
}
.field input:focus { border-color: var(--a-ink); box-shadow: 0 0 0 3px rgba(91, 98, 54, 0.15); }
.error { color: var(--a-err); font-size: 14px; }

@media (max-width: 520px) {
  .tabs { gap: 8px; padding: 32px 12px 0; }
  .tabs a { flex: 1 1 auto; min-width: 0; padding: 0 6px; font-size: 13px; letter-spacing: 0.06em; }
}
</style>
