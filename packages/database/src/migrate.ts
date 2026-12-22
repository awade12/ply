// The lock makes servers that start together take turns. It needs a single connection to hold.
import { join } from 'node:path'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { connectDatabase } from './client.ts'

const migrationLock = 7_301_948

export async function migrateDatabase(url: string) {
  const { connection, database } = connectDatabase(url, 1)
  try {
    await connection`select pg_advisory_lock(${migrationLock})`
    await migrate(database, { migrationsFolder: join(import.meta.dirname, '../migrations') })
  } finally {
    await connection.end()
  }
}

if (import.meta.main) {
  const url = process.env.DATABASE_URL
  if (!url) throw new Error('Set DATABASE_URL first')
  await migrateDatabase(url)
  console.log('Database is up to date')
}
