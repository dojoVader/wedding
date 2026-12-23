import { DataSource } from 'typeorm'
import { dataSourceOptions } from '../src/db/data-source.js'

/** Recreates the wedding_test database from the real migrations. */
export async function resetTestDatabase() {
  const admin = new DataSource(dataSourceOptions((key) => (key === 'DB_NAME' ? 'wedding' : process.env[key])))
  await admin.initialize()
  const exists = await admin.query(`SELECT 1 FROM pg_database WHERE datname = 'wedding_test'`)
  if (!exists.length) await admin.query('CREATE DATABASE wedding_test')
  await admin.destroy()

  // Start from an empty schema and apply the real migrations, so they get tested too.
  const test = new DataSource({ ...dataSourceOptions(), dropSchema: true, migrationsRun: true })
  await test.initialize()
  await test.destroy()
}
