// Remembers, in a cookie, that this visitor has opened the invitation.
const COOKIE = 'invitation_opened'
const ONE_YEAR = 365 * 24 * 60 * 60

export const invitationOpened = () => document.cookie.split('; ').includes(`${COOKIE}=1`)

export function rememberInvitation() {
  document.cookie = `${COOKIE}=1; max-age=${ONE_YEAR}; path=/; samesite=lax`
}
