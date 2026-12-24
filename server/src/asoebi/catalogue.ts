/**
 * What guests can order, and the order deadline. The Aso Ebi page shows the same
 * items; the server works out titles and the total from this list, so prices can't
 * be changed from the browser.
 */
export const ASOEBI_ITEMS = {
  w: { title: 'For Women', price: 150_000 },
  g: { title: 'Jacob Gele', price: 35_000 },
  m10: { title: 'For Men — 10 Yards', price: 400_000 },
  m5: { title: 'For Men — 5 Yards', price: 200_000 },
  f: { title: 'Fila', price: 10_000 },
  gm: { title: 'Aso ebi + Fila', price: 150_000 },
  bm: { title: 'Aso ebi with Gele (Hace)', price: 100_000 },
} as const

export type AsoebiItemId = keyof typeof ASOEBI_ITEMS
export const ASOEBI_ITEM_IDS = Object.keys(ASOEBI_ITEMS) as AsoebiItemId[]

/**
 * The order forms and what each one sells: everyone's form on /aso-ebi, and the
 * password-protected groomsmen (men) and bridesmaid (women) forms.
 */
export const ASOEBI_FORMS = {
  guest: ['w', 'g', 'm10', 'm5', 'f'],
  men: ['gm'],
  women: ['bm'],
} as const satisfies Record<string, readonly AsoebiItemId[]>

export type AsoebiForm = keyof typeof ASOEBI_FORMS
export const ASOEBI_FORM_IDS = Object.keys(ASOEBI_FORMS) as AsoebiForm[]

/**
 * What the two password-protected forms show. It is sent only to visitors who have entered
 * the password (GET /api/asoebi/forms/:form), so it must not be copied into the website.
 */
const PARTY_ACCOUNT = { name: 'Odunyemi Abiola', bank: 'Access Bank', number: '0041444577' }
export const PARTY_FORMS = {
  men: { title: 'Groomsmen Asoebi', items: [{ id: 'gm', ...ASOEBI_ITEMS.gm, desc: 'For groomsmen' }], account: PARTY_ACCOUNT },
  women: { title: 'Bridesmaid Asoebi', items: [{ id: 'bm', ...ASOEBI_ITEMS.bm, desc: 'For bridesmaids' }], account: PARTY_ACCOUNT },
} as const
export type PartyForm = keyof typeof PARTY_FORMS

export const MAX_QTY = 5

/** Orders close at the end of 31 January 2027, Lagos time. ASOEBI_DEADLINE overrides it. */
export const DEFAULT_DEADLINE = '2027-01-31T23:59:59+01:00'

/** Proof of payment: JPG, PNG or PDF up to 1 MB. */
export const MAX_PROOF_BYTES = 1024 * 1024
