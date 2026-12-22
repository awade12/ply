import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from './schema/index.ts'

export function connectDatabase(url: string, maxConnections = 10) {
  const connection = postgres(url, { max: maxConnections, onnotice: () => {} })
  const database = drizzle(connection, { schema, casing: 'snake_case' })
  return { connection, database }
}

export type Connection = ReturnType<typeof connectDatabase>['connection']
export type Database = ReturnType<typeof connectDatabase>['database']
export type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
