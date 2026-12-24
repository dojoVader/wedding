// Runs against the Docker database (docker compose up -d db), in a separate
// wedding_test database that is wiped and re-migrated on every run.
process.env.ADMIN_USERNAME = 'admin'
process.env.ADMIN_PASSWORD = 'secret'
process.env.ASOEBI_GROOMSMEN_PASSWORD = 'grooms'
process.env.ASOEBI_BRIDESMAID_PASSWORD = 'brides'
process.env.DB_NAME = 'wedding_test'
// Proof-of-payment files from the tests go here, not into real uploads.
process.env.UPLOADS_DIR = new URL('../../.test-uploads', import.meta.url).pathname
