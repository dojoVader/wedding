import 'reflect-metadata'
import { fileURLToPath } from 'node:url'
import { DataSource, type DataSourceOptions } from 'typeorm'
import { Session } from '../admin/entities/session.entity.js'
import { Family } from '../tickets/entities/family.entity.js'
import { Ticket } from '../tickets/entities/ticket.entity.js'
import { Rsvp } from '../tickets/entities/rsvp.entity.js'
import { AsoebiOrder } from '../asoebi/entities/asoebi-order.entity.js'
import { GuestPhoto } from '../photos/entities/guest-photo.entity.js'
import { SmsMessage } from '../sms/entities/sms-message.entity.js'
import { SmsSettings } from '../sms/entities/sms-settings.entity.js'

type Env = (key: string) => string | undefined

// One place for the connection settings. The app reads them through ConfigService;
// the TypeORM CLI (npm run migration:*) and the tests read process.env.
// Defaults suit running on the host against the Docker database; docker-compose
// sets DB_HOST/DB_PORT for the container.
export function dataSourceOptions(env: Env = (key) => process.env[key]): DataSourceOptions {
  return {
    type: 'postgres',
    host: env('DB_HOST') || 'localhost',
    port: Number(env('DB_PORT')) || 5433,
    username: env('DB_USER') || 'wedding',
    password: env('DB_PASSWORD'),
    database: env('DB_NAME') || 'wedding',
    entities: [Session, Family, Ticket, Rsvp, AsoebiOrder, GuestPhoto, SmsSettings, SmsMessage],
    // Compiled migrations; the source files live in src/db/migrations.
    migrations: [fileURLToPath(new URL('./migrations/*.js', import.meta.url))],
    // Schema changes only ever happen through migrations.
    synchronize: false,
    // UUIDs come from Postgres' built-in gen_random_uuid(), so no extension is needed.
    uuidExtension: 'pgcrypto',
  }
}

export default new DataSource(dataSourceOptions())
