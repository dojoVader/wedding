<script setup>
import { ref, onMounted } from 'vue'
import AsoEbi from '../AsoEbi.vue'

// The groomsmen's (men) or bridesmaids' (women) form. Its items, prices and account come
// from the server, which only sends them once the password has been entered.
const props = defineProps({ form: { type: String, required: true } })
const emit = defineEmits(['locked'])

const details = ref(null)
const error = ref('')

async function load() {
  error.value = ''
  try {
    const res = await fetch(`/api/asoebi/forms/${props.form}`)
    if (res.status === 401) return emit('locked')
    if (!res.ok) throw new Error(`Status ${res.status}`)
    details.value = await res.json()
  } catch (err) {
    console.error(err)
    error.value = 'We couldn’t load the form. Please check your connection and try again.'
  }
}
onMounted(load)
</script>

<template>
  <AsoEbi v-if="details" :form="form" v-bind="details" />
  <div v-else-if="error" class="card">
    <form @submit.prevent="load">
      <div role="alert">{{ error }}</div>
      <button type="submit">Try again</button>
    </form>
  </div>
</template>

<style scoped src="./card.css"></style>
<style scoped>
button { height: 48px; border: 0; border-radius: 2px; background: var(--a-ink); color: var(--a-card); font: inherit; cursor: pointer; }
</style>
