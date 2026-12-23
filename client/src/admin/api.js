// Calls to /api/admin/*, shared by the admin pages.
export const OFFLINE = 'Could not reach the server. Please try again.'

/** Thrown when the admin session has ended; the page should show the sign-in form. */
export class SignedOut extends Error {
  constructor() {
    super('Your session has ended. Please sign in again.')
  }
}

export async function adminApi(path, { method = 'GET', body } = {}) {
  let res
  try {
    res = await fetch(`/api/admin/${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new Error(OFFLINE)
  }
  const data = res.status === 204 ? null : await res.json().catch(() => null)
  // A 401 from the login itself means wrong credentials, not an expired session.
  if (res.status === 401 && path !== 'login') throw new SignedOut()
  if (!res.ok) throw new Error(typeof data?.message === 'string' ? data.message : OFFLINE)
  return data
}
