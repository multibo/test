import { env } from 'cloudflare:workers'
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'

import * as schema from './schema.js'

if (schema.INCOMPLETE_SCHEMA) {
  throw new Error('The original db/schema.ts was not included. Restore it before using the database-backed app.')
}

const client = postgres(env.HYPERDRIVE.connectionString, {
  fetch_types: false,
  idle_timeout: 20,
  max_lifetime: 60,
  max: 5,
  prepare: false,
})

export const db = drizzle(client, { schema })
export const t = schema
