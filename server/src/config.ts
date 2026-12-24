// Checked once at startup by ConfigModule, so a missing setting stops the server
// with a clear message instead of failing later on the first database query.
const REQUIRED = ['ADMIN_USERNAME', 'ADMIN_PASSWORD', 'ASOEBI_GROOMSMEN_PASSWORD', 'ASOEBI_BRIDESMAID_PASSWORD', 'DB_PASSWORD']

export function validateEnv(env: Record<string, unknown>) {
  const missing = REQUIRED.filter((key) => !env[key])
  if (missing.length) throw new Error(`Missing environment variables: ${missing.join(', ')}. Set them in .env.`)
  for (const key of ['DB_PORT', 'PORT']) {
    if (env[key] !== undefined && !Number.isInteger(Number(env[key]))) throw new Error(`${key} must be a number`)
  }
  return env
}
