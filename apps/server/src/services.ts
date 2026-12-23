import { type Connection, connectDatabase, type Database } from '@tracker/database'
import { type Auth, createAuth } from './account/auth.ts'
import { createSendEmail, type SendEmail } from './account/email/send-email.ts'
import { createLocalLinks, type LocalLinks } from './account/local-links.ts'
import type { Environment } from './environment.ts'
import { createStorage, type Storage } from './file/storage.ts'
import { createEventFeed, type EventFeed } from './live/event-feed.ts'
import { createSendPush, type SendPush } from './notification/push.ts'

export type Services = {
  auth: Auth
  connection: Connection
  database: Database
  environment: Environment
  feed: EventFeed
  localLinks: LocalLinks
  sendEmail: SendEmail
  sendPush: SendPush
  storage: Storage | null
}

export async function createServices(
  environment: Environment,
  sendEmail: SendEmail = createSendEmail(environment),
  sendPush: SendPush = createSendPush(environment),
): Promise<Services> {
  const { connection, database } = connectDatabase(environment.DATABASE_URL)
  const localLinks = createLocalLinks(environment)
  const auth = createAuth({ database, environment, localLinks, sendEmail })
  const feed = await createEventFeed(connection)
  const storage = createStorage(environment)
  return { auth, connection, database, environment, feed, localLinks, sendEmail, sendPush, storage }
}
