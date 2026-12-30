<script setup>
import { ref, reactive, computed, provide, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { adminApi, SignedOut, OFFLINE } from '../../admin/api'
import '../../admin/admin.css'

// Shell of the admin area: signs in, then shows the sidebar and the chosen page.
const route = useRoute()
const state = ref('loading') // loading | login | in
const form = reactive({ username: '', password: '' })
const error = ref('')
const busy = ref(false)

const NAV = [
  { to: '/admin', label: 'Family Invitations', match: (p) => p === '/admin' || p.startsWith('/admin/families') },
  { to: '/admin/asoebi', label: 'Aso Ebi', match: (p) => p === '/admin/asoebi' },
  { to: '/admin/asoebi/men', label: 'Groomsmen Aso Ebi', match: (p) => p === '/admin/asoebi/men' },
  { to: '/admin/asoebi/women', label: 'Bridesmaid Aso Ebi', match: (p) => p === '/admin/asoebi/women' },
  { to: '/admin/gallery', label: 'Album Gallery', match: (p) => p.startsWith('/admin/gallery') },
  { to: '/admin/sms', label: 'SMS', match: (p) => p.startsWith('/admin/sms') },
  { to: '/admin/wishlists', label: 'Wishlists', match: (p) => p.startsWith('/admin/wishlists') },
]
const current = computed(() => NAV.find((n) => n.match(route.path)))

// Pages call this when the server says the session has ended.
provide('signedOut', () => {
  state.value = 'login'
  error.value = new SignedOut().message
})

// Font used by the admin pages only.
onMounted(() => {
  if (!document.getElementById('admin-fonts')) {
    const link = document.createElement('link')
    link.id = 'admin-fonts'
    link.rel = 'stylesheet'
    link.href = 'https://fonts.googleapis.com/css2?family=Alegreya+Sans:wght@400;500;700&display=swap'
    document.head.appendChild(link)
  }
})

onMounted(async () => {
  try {
    await adminApi('me')
    state.value = 'in'
  } catch (err) {
    state.value = 'login'
    if (!(err instanceof SignedOut)) error.value = err.message
  }
})

async function login() {
  busy.value = true
  error.value = ''
  try {
    await adminApi('login', { method: 'POST', body: form })
    state.value = 'in'
  } catch (err) {
    error.value = err.message || OFFLINE
  } finally {
    form.password = ''
    busy.value = false
  }
}

async function logout() {
  busy.value = true
  try {
    await adminApi('logout', { method: 'POST' })
    state.value = 'login'
    error.value = ''
  } catch (err) {
    error.value = err.message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="admin admin-shell">
    <div v-if="state === 'login'" class="login-wrap">
      <form class="login" @submit.prevent="login">
        <p class="brand">Admin</p>
        <label>
          <span class="label">Username</span>
          <input v-model="form.username" autocomplete="username" autocapitalize="none" required />
        </label>
        <label>
          <span class="label">Password</span>
          <input v-model="form.password" type="password" autocomplete="current-password" required />
        </label>
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <button type="submit" class="btn" :disabled="busy">{{ busy ? 'Signing in…' : 'Sign in' }}</button>
      </form>
    </div>

    <template v-else-if="state === 'in'">
      <aside class="sidebar">
        <RouterLink to="/admin" class="brand">Admin</RouterLink>
        <nav aria-label="Admin">
          <RouterLink
            v-for="n in NAV"
            :key="n.to"
            :to="n.to"
            :class="{ active: current === n }"
            :aria-current="current === n ? 'page' : undefined"
          >{{ n.label }}</RouterLink>
        </nav>
        <div class="sidebar-foot">
          <RouterLink to="/">View website</RouterLink>
          <button type="button" class="link" :disabled="busy" @click="logout">Sign out</button>
        </div>
      </aside>
      <div class="content">
        <!-- Keyed, so pages sharing a component (the Aso Ebi ones) load their own orders -->
        <RouterView :key="route.path" />
      </div>
    </template>
  </div>
</template>

<style scoped>
.admin-shell {
  min-height: 100vh;
  min-height: 100dvh;
  display: grid;
  grid-template-columns: 252px 1fr;
  background: var(--cream);
}
.brand {
  font-family: var(--script);
  font-size: 40px;
  line-height: 1;
  color: var(--a-brown);
  text-decoration: none;
}
.sidebar {
  position: sticky;
  top: 0;
  height: 100vh;
  height: 100dvh;
  display: flex;
  flex-direction: column;
  gap: 40px;
  padding: 34px 22px 28px;
  border-right: 1px solid var(--a-line);
}
.sidebar .brand:hover { color: var(--a-brown); }
nav { display: flex; flex-direction: column; gap: 6px; }
nav a {
  padding: 13px 16px;
  font-size: 16px;
  color: var(--a-text);
  text-decoration: none;
}
nav a:hover { background: rgba(89, 64, 43, 0.06); color: var(--a-text); }
nav a.active { background: var(--a-brown); color: var(--cream); }
.sidebar-foot { margin-top: auto; display: flex; flex-direction: column; align-items: flex-start; gap: 10px; padding: 0 16px; font-size: 15px; }
.content { padding: 38px 56px 64px; min-width: 0; }

.login-wrap { grid-column: 1 / -1; display: grid; place-items: center; padding: 24px; }
.login { width: min(340px, 100%); display: flex; flex-direction: column; gap: 22px; }
.login .brand { text-align: center; margin-bottom: 8px; font-size: 52px; }
.login .btn { margin-top: 6px; }

@media (max-width: 860px) {
  .admin-shell { grid-template-columns: 1fr; grid-template-rows: auto 1fr; }
  .sidebar {
    position: static;
    height: auto;
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px 20px;
    padding: 16px 20px;
    border-right: 0;
    border-bottom: 1px solid var(--a-line);
  }
  .brand { font-size: 32px; }
  nav { flex-direction: row; flex-wrap: wrap; gap: 4px; }
  nav a { padding: 8px 12px; font-size: 15px; }
  .sidebar-foot { margin: 0 0 0 auto; flex-direction: row; gap: 16px; padding: 0; }
  .content { padding: 28px 20px 48px; }
}
</style>
