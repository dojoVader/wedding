<script setup>
import { ref, watch, onMounted } from 'vue'
import { useRoute } from 'vue-router'

const OFFLINE = 'We couldn’t reach the server. Please check your connection and try again.'

const route = useRoute()
// Only the Groomsmen and Bridesmaid pages (meta.password) need the password; it opens both.
const state = ref('loading') // loading | locked | open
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
    const data = res.ok ? await res.json() : null
    state.value = data?.unlocked ? 'open' : 'locked'
  } catch {
    state.value = 'locked'
  }
})

async function unlock() {
  if (!password.value) return (error.value = 'Please enter the password.')
  checking.value = true
  error.value = ''
  try {
    const res = await fetch('/api/asoebi/access', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: password.value }),
    })
    if (res.ok) {
      password.value = ''
      state.value = 'open'
      return
    }
    const data = await res.json().catch(() => null)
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
      <RouterLink to="/aso-ebi/men">Groomsmen</RouterLink>
      <RouterLink to="/aso-ebi/women">Bridesmaid</RouterLink>
    </nav>

    <RouterView v-if="!route.meta.password || state === 'open'" />

    <div v-else-if="state === 'locked'" class="card">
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
.tabs a:hover,
.tabs a.router-link-active,
button { background: var(--a-ink); color: var(--a-card); }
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

@media (max-width: 400px) {
  .tabs { gap: 8px; }
  .tabs a { padding: 0 10px; font-size: 14px; letter-spacing: 0.12em; }
}
</style>
