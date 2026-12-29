<script setup>
import { ref, computed, inject, onMounted, nextTick } from 'vue'
import { adminApi, SignedOut } from '../../admin/api'

const signedOut = inject('signedOut')

const photos = ref(null) // null while loading, newest first
const error = ref('')
const when = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })
const date = (p) => when.format(new Date(p.createdAt))
const url = (p, size) => `/api/admin/photos/${p.id}/${size}`

function fail(err, target) {
  if (err instanceof SignedOut) return signedOut()
  target.value = err.message
}

onMounted(async () => {
  try {
    photos.value = await adminApi('photos')
  } catch (err) {
    fail(err, error)
  }
})

// ── Lightbox
const dialog = ref(null)
const index = ref(-1)
const open = computed(() => photos.value?.[index.value])
const broken = ref(false)
const confirming = ref(false)
const working = ref(false)
const dialogError = ref('')

function go(i) {
  index.value = i
  broken.value = confirming.value = false
  dialogError.value = ''
}
async function show(i) {
  go(i)
  await nextTick()
  dialog.value.showModal()
}
function step(by) {
  const to = index.value + by
  if (!working.value && to >= 0 && to < photos.value.length) go(to)
}
// Clicking the dark area around the photo closes it.
function onClick(e) {
  if (e.target === dialog.value || e.target.classList.contains('stage')) dialog.value.close()
}

async function remove() {
  working.value = true
  dialogError.value = ''
  try {
    await adminApi(`photos/${open.value.id}`, { method: 'DELETE' })
    photos.value.splice(index.value, 1)
    if (!photos.value.length) dialog.value.close()
    else go(Math.min(index.value, photos.value.length - 1))
  } catch (err) {
    fail(err, dialogError)
  } finally {
    working.value = false
  }
}
</script>

<template>
  <section class="page-body">
    <h1>Album Gallery</h1>
    <p v-if="error" class="error" role="alert">{{ error }}</p>

    <template v-else-if="photos">
      <p class="count">{{ photos.length === 1 ? '1 photo' : `${photos.length} photos` }} from guests</p>
      <hr class="rule" />
      <p v-if="!photos.length" class="empty">No photos yet. They appear here as guests upload them on the homepage.</p>
      <ul v-else class="grid">
        <li v-for="(p, i) in photos" :key="p.id">
          <button type="button" class="thumb" :aria-label="`Enlarge photo ${i + 1}, sent ${date(p)}`" @click="show(i)">
            <img :src="url(p, 'thumb')" alt="" loading="lazy" />
          </button>
        </li>
      </ul>
    </template>

    <dialog
      ref="dialog"
      class="lightbox"
      aria-label="Photo"
      @click="onClick"
      @close="index = -1"
      @keydown.left.prevent="step(-1)"
      @keydown.right.prevent="step(1)"
    >
      <template v-if="open">
        <div class="stage">
          <p v-if="broken" class="broken">This photo couldn’t be loaded.</p>
          <!-- Keyed, so the previous photo doesn't stay up while the next one loads -->
          <img v-else :key="open.id" :src="url(open, 'full')" :alt="`Guest photo sent ${date(open)}`" @error="broken = true" />
        </div>
        <button type="button" class="round close" aria-label="Close" autofocus @click="dialog.close()">✕</button>
        <button v-if="index > 0" type="button" class="round prev" aria-label="Previous photo" @click="step(-1)">‹</button>
        <button v-if="index < photos.length - 1" type="button" class="round next" aria-label="Next photo" @click="step(1)">›</button>

        <footer>
          <span v-if="dialogError" class="problem" role="alert">{{ dialogError }}</span>
          <template v-if="confirming">
            <span>Delete this photo? This can’t be undone.</span>
            <button type="button" class="link" :disabled="working" @click="remove">{{ working ? 'Deleting…' : 'Yes, delete' }}</button>
            <button type="button" class="link" :disabled="working" @click="confirming = false">Cancel</button>
          </template>
          <template v-else>
            <span>{{ index + 1 }} of {{ photos.length }} · {{ date(open) }}</span>
            <a :href="url(open, 'full')" :download="`guest-photo-${open.id.slice(0, 8)}.jpg`">Download</a>
            <button type="button" class="link" @click="confirming = true">Delete</button>
          </template>
        </footer>
      </template>
    </dialog>
  </section>
</template>

<style scoped>
.page-body { max-width: 1000px; display: flex; flex-direction: column; gap: 20px; }
.count { color: var(--a-muted); }
.grid { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 12px; }
.thumb { display: block; width: 100%; aspect-ratio: 1; padding: 0; border: 0; background: var(--a-line); cursor: zoom-in; overflow: hidden; }
.thumb img { width: 100%; height: 100%; object-fit: cover; transition: filter 0.2s; }
.thumb:focus-visible { outline: 2px solid var(--a-brown); outline-offset: 3px; }
@media (hover: hover) { .thumb:hover img { filter: brightness(0.86); } }

.lightbox {
  width: 100vw;
  height: 100dvh;
  max-width: none;
  max-height: none;
  padding: 0;
  border: 0;
  background: rgba(24, 18, 12, 0.94);
  color: #f4f1e8;
}
.lightbox[open] { display: grid; grid-template-rows: minmax(0, 1fr) auto; }
.stage { display: flex; align-items: center; justify-content: center; min-height: 0; padding: 64px 72px 12px; }
.stage img { max-width: 100%; max-height: 100%; object-fit: contain; }
.round {
  position: absolute;
  width: 46px;
  height: 46px;
  padding: 0;
  font: 26px/1 'Alegreya Sans', sans-serif;
  color: #f4f1e8;
  background: rgba(0, 0, 0, 0.45);
  border: 1px solid rgba(244, 241, 232, 0.35);
  border-radius: 50%;
  cursor: pointer;
}
.round:hover { background: rgba(0, 0, 0, 0.8); }
.round:focus-visible { outline: 2px solid #f4f1e8; outline-offset: 2px; }
.close { top: 12px; right: 14px; font-size: 18px; }
.prev { left: 14px; top: calc(50% - 23px); }
.next { right: 14px; top: calc(50% - 23px); }
footer { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px 24px; padding: 12px 16px 20px; font-size: 16px; }
.lightbox footer a,
.lightbox footer .link { color: #ecd9a8; }
.problem { width: 100%; text-align: center; color: #f0b4a8; }

@media (max-width: 640px) {
  .grid { grid-template-columns: repeat(3, 1fr); gap: 6px; }
  .stage { padding: 66px 8px 8px; }
  .prev, .next { top: auto; bottom: 84px; }
}
</style>
