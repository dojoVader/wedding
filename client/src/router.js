import { createRouter, createWebHistory } from 'vue-router'
import Home from './views/Home.vue'
import Schedule from './views/Schedule.vue'
import Details from './views/Details.vue'
import Story from './views/Story.vue'
import Privacy from './views/Privacy.vue'

export const routes = [

  { path: '/', name: 'Home', component: Home, meta: { page: 'home' } },
  { path: '/story', name: 'Story', component: Story},
  { path: '/schedule', name: 'Wedding Schedule', component: Schedule },
  { path: '/details', name: 'Details', component: Details },
  {
    path: '/aso-ebi',
    name: 'Aso Ebi',
    // Shows the General / Groomsmen / Bridesmaid links above the page, and asks for a password on the last two (meta.password names the form it opens)
    component: () => import('./views/asoebi/AsoEbiLayout.vue'),
    meta: { page: 'aso-ebi' },
    children: [
      { path: '', name: 'Aso Ebi order', component: () => import('./views/AsoEbi.vue') },
      { path: 'men', name: 'Groomsmen Aso Ebi', component: () => import('./views/asoebi/AsoEbiParty.vue'), props: { form: 'men' }, meta: { password: 'men' } },
      { path: 'women', name: 'Bridesmaid Aso Ebi', component: () => import('./views/asoebi/AsoEbiParty.vue'), props: { form: 'women' }, meta: { password: 'women' } },
    ],
  },
  // The homepage, scrolled down to its RSVP form
  { path: '/rsvp', name: 'RSVP', component: Home, meta: { page: 'home', scrollTo: '#rsvp' } },
  { path: '/privacy', name: 'Privacy Policy', component: Privacy },
]

// Addresses used to look like /#/details. Links shared back then still work: they go to
// the same page without the #.
const fromOldLink = (hash) => (hash.startsWith('#/') ? '/' + hash.slice(1).replace(/^\/+/, '') : null)
const oldLink = fromOldLink(window.location.hash)
if (oldLink) window.history.replaceState(null, '', oldLink)

const router = createRouter({
  // Nginx answers every page address with index.html (see nginx/default.conf).
  history: createWebHistory(),
  routes: [
    ...routes,
    // Kept out of `routes` so it doesn't appear in the site menu.
    {
      path: '/admin',
      component: () => import('./views/admin/AdminLayout.vue'),
      meta: { admin: true },
      children: [
        { path: '', name: 'Admin', component: () => import('./views/admin/AdminFamilies.vue') },
        { path: 'families/:id(\\d+)', name: 'Admin family', component: () => import('./views/admin/AdminFamily.vue') },
        {
          path: 'asoebi',
          name: 'Admin Aso Ebi',
          component: () => import('./views/admin/AdminAsoebi.vue'),
          props: { form: 'guest', title: 'Aso Ebi' },
        },
        {
          path: 'asoebi/men',
          name: 'Admin Groomsmen Aso Ebi',
          component: () => import('./views/admin/AdminAsoebi.vue'),
          props: { form: 'men', title: 'Groomsmen Aso Ebi' },
        },
        {
          path: 'asoebi/women',
          name: 'Admin Bridesmaid Aso Ebi',
          component: () => import('./views/admin/AdminAsoebi.vue'),
          props: { form: 'women', title: 'Bridesmaid Aso Ebi' },
        },
        {
          path: 'gallery',
          name: 'Admin gallery',
          component: () => import('./views/admin/AdminPhotos.vue'),
        },
        { path: 'sms', name: 'Admin SMS', component: () => import('./views/admin/AdminSms.vue') },
        {
          path: 'wishlists',
          name: 'Admin wishlists',
          component: () => import('./views/admin/AdminPlaceholder.vue'),
          props: { title: 'Wishlists', text: 'Wishlist management is coming soon.' },
        },
      ],
    },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
  scrollBehavior(to, from, savedPosition) {
    stopGlide()
    if (savedPosition) return savedPosition
    if (!to.meta.scrollTo) return { top: 0 }
    return waitFor(to.meta.scrollTo).then((el) => {
      if (!el) return { top: 0 }
      glideTo(el)
      return false // glideTo does the scrolling
    })
  },
})

// An old link opened in a tab that already has the site open.
router.beforeEach((to) => {
  const path = fromOldLink(to.hash)
  if (path) return { ...router.resolve(path), replace: true }
})

// After the site is rebuilt, a tab opened earlier still asks for the old page files
// (e.g. AsoEbi-<old>.js), which are gone, so links to those pages did nothing. Load
// the new version of the site at the page that was clicked. The stored flag stops a
// reload loop if the file is missing for another reason (e.g. offline).
const RELOADED = 'reloaded-for-update'
router.onError((err, to) => {
  const missingFile = /dynamically imported module|Importing a module script failed|error loading dynamically/i.test(
    err?.message || '',
  )
  if (!missingFile || sessionStorage.getItem(RELOADED) === to.fullPath) return
  sessionStorage.setItem(RELOADED, to.fullPath)
  location.assign(router.resolve(to.fullPath).href)
})
router.afterEach(() => sessionStorage.removeItem(RELOADED))

export default router

// Coming from another page, the target only appears once the page fade has finished.
function waitFor(selector, timeout = 1500) {
  const start = performance.now()
  return new Promise((resolve) => {
    const check = () => {
      const el = document.querySelector(selector)
      if (el || performance.now() - start > timeout) resolve(el)
      else requestAnimationFrame(check)
    }
    check()
  })
}

// A link back to the route already open (e.g. RSVP after scrolling away) doesn't navigate,
// so scroll again ourselves.
export function rescroll(route) {
  const el = route.meta.scrollTo && document.querySelector(route.meta.scrollTo)
  if (el) glideTo(el)
}

// Scrolls gently to an element. The browser's own smooth scrolling covers a page this
// long so fast that it looks like a jump. Stops if the visitor scrolls themselves.
const GLIDE_MS = 2200
const TAKEOVER = ['wheel', 'touchstart', 'mousedown', 'keydown']
let stopGlide = () => {}
function glideTo(el) {
  stopGlide()
  let frame
  const stop = () => {
    cancelAnimationFrame(frame)
    TAKEOVER.forEach((type) => window.removeEventListener(type, stop))
  }
  stopGlide = stop
  TAKEOVER.forEach((type) => window.addEventListener(type, stop, { passive: true }))

  const from = window.scrollY
  // scroll-margin-top keeps the target clear of the sticky menu bar
  const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0
  let start
  const step = (now) => {
    if (!el.isConnected) return stop() // they went to another page
    start ??= now
    const t = Math.min(1, (now - start) / GLIDE_MS)
    const eased = t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2
    // Measured every time, as images loading on the way can move it.
    const target = el.getBoundingClientRect().top + window.scrollY - margin
    window.scrollTo({ top: from + (target - from) * eased, behavior: 'instant' })
    if (t < 1) frame = requestAnimationFrame(step)
    else stop()
  }
  frame = requestAnimationFrame(step)
}
