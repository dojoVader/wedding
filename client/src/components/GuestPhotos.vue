<script setup>
import { ref, computed } from 'vue'
import { preparePhoto } from '../photoFiles'

// Guests' photos go to the Album Gallery in the admin area; they aren't shown on the site.
const input = ref(null)
const busy = ref(false)
const total = ref(0)
const done = ref(0)
const sent = ref(0) // in the last batch
const failed = ref([]) // files to try again
const unreadable = ref([]) // names of files that aren't photos this browser can open
const problem = ref('')
const over = ref(false)

const photos = (n) => (n === 1 ? '1 photo' : `${n} photos`)
const label = computed(() => (busy.value ? `Sending ${Math.min(done.value + 1, total.value)} of ${total.value}…` : 'Upload photos'))

async function send({ photo, thumb }) {
  const body = new FormData()
  body.append('photo', photo, 'photo.jpg')
  body.append('thumb', thumb, 'thumb.jpg')
  const res = await fetch('/api/photos', { method: 'POST', body })
  if (res.ok) return
  const data = await res.json().catch(() => null)
  throw new Error(res.status < 500 && typeof data?.message === 'string' ? data.message : 'Sorry, something went wrong.')
}

// One at a time, so a phone doesn't run out of memory and a lost connection costs little.
async function upload(files) {
  if (busy.value || !files.length) return
  busy.value = true
  total.value = files.length
  done.value = sent.value = 0
  failed.value = []
  unreadable.value = []
  problem.value = ''
  for (const file of files) {
    let ready
    try {
      ready = await preparePhoto(file)
    } catch {
      unreadable.value.push(file.name)
    }
    if (ready) {
      try {
        await send(ready)
        sent.value++
      } catch (err) {
        failed.value.push(file)
        problem.value = err instanceof TypeError ? 'Please check your connection.' : err.message
      }
    }
    done.value++
  }
  busy.value = false
}

function onPick(e) {
  const files = [...e.target.files]
  e.target.value = '' // so the same photo can be chosen again
  upload(files)
}
function onDrop(e) {
  over.value = false
  upload([...e.dataTransfer.files])
}
</script>

<template>
  <section class="guest-photos" aria-labelledby="guest-photos-title">
    <p class="eyebrow">Guest photos</p>
    <h2 id="guest-photos-title">Seen through your eyes</h2>

    <div class="drop" :class="{ over }" @dragover.prevent="over = true" @dragleave="over = false" @drop.prevent="onDrop">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3 M7.500 7.500 12 3l4.500 4.500 M3 16v4a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-4" /></svg>
      <h3>Add your photos</h3>
      <p class="lead">Share the day as you saw it: every angle, every candid, every dance.</p>
      <!-- Not image/*: leaving HEIC out makes iPhones hand over a JPEG instead -->
      <input ref="input" type="file" accept="image/jpeg,image/png,image/webp" multiple hidden @change="onPick" />
      <button type="button" class="upload button-clear" :disabled="busy" @click="input.click()">{{ label }}</button>

      <div class="result" aria-live="polite">
        <template v-if="!busy">
          <p v-if="sent">Thank you! We received {{ photos(sent) }}.</p>
          <p v-if="failed.length" class="error">
            {{ photos(failed.length) }} couldn’t be sent. {{ problem }}
            <button type="button" class="retry" @click="upload(failed)">Try again</button>
          </p>
          <p v-if="unreadable.length" class="error">We couldn’t open {{ unreadable.join(', ') }}. Please send photos as JPG or PNG.</p>
        </template>
      </div>
    </div>
  </section>
</template>

<style scoped>
.guest-photos { padding: 60px 24px 100px; text-align: center; font-family: var(--menu); color: var(--olive-deep); }
.eyebrow { margin: 0 -0.3em 18px 0; font-size: 13px; letter-spacing: 0.3em; text-transform: uppercase; color: var(--olive-dark); }
h2 { margin: 0 0 56px; font-size: clamp(26px, 5vw, 46px); font-weight: 400; line-height: 1.15; color: var(--heading); }
.drop {
  max-width: 1000px;
  margin: 0 auto;
  padding: 44px 24px 40px;
  border: 1px dashed #c2a35a;
  border-radius: 4px;
  background: #f5ecda;
  transition: background-color 0.2s;
}
.drop.over { background: #ecdfc3; }
svg { width: 38px; height: 38px; fill: none; stroke: #b08d3c; stroke-width: 1.4; stroke-linecap: round; stroke-linejoin: round; }
h3 { margin: 16px 0 12px; font-size: 23px; font-weight: 400; color: var(--heading); }
.lead { max-width: 400px; margin: 0 auto 28px; font-size: 17px; line-height: 1.6; text-wrap: balance; }
.upload {
  min-height: 50px;
  padding: 0 30px;
  font: inherit;
  font-size: 14px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--olive-deep);
  background: transparent;
  border: 1px solid #b08d3c;
  border-radius: 2px;
  cursor: pointer;
}
.upload:disabled { cursor: wait; }
.result p { margin: 20px auto 0; max-width: 560px; font-size: 16px; line-height: 1.6; overflow-wrap: anywhere; }
.result .error { color: #9a3b2e; }
.retry { padding: 0; font: inherit; color: inherit; background: none; border: 0; text-decoration: underline; cursor: pointer; }

@media (max-width: 800px) {
  .guest-photos { padding: 40px 24px 70px; }
  h2 { margin-bottom: 36px; }
}
</style>
