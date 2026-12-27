import { serve } from '@hono/node-server'
import { migrateDatabase } from '@tracker/database'
import { createApp } from './app.ts'
import { forgetUnreadableKeys } from './connection/setup/forget-unreadable-keys.ts'
import { purgeDeleted } from './deleted/purge-deleted.ts'
import { readEnvironment } from './environment.ts'
import { purgeFiles } from './file/purge-files.ts'
import { purgeComments } from './issue/comment/deleted-comments.ts'
import { makeDueIssues } from './issue/repeat/make-next-issue.ts'
import { runEveryMinute } from './live/every-minute.ts'
import { remindPeople } from './notification/due/remind-people.ts'
import { watchMentions } from './notification/mention/watch-mentions.ts'
import { watchMoves } from './notification/move/watch-moves.ts'
import { createServices } from './services.ts'
import { purgeDeliveries } from './webhook/send/deliver.ts'
import { watchDeliveries } from './webhook/send/watch-deliveries.ts'

const dayMilliseconds = 86_400_000
const longestUploadMilliseconds = 3_600_000
const environment = readEnvironment()
await migrateDatabase(environment.DATABASE_URL)

const services = await createServices(environment)
await forgetUnreadableKeys(services.database, environment.AUTH_SECRET)
services.storage?.prepare().catch(console.error)
const watchers = [
  watchMoves(services),
  watchMentions(services),
  watchDeliveries(services),
  runEveryMinute(() => makeDueIssues(services.database)),
  runEveryMinute(() => remindPeople(services)),
]
const hostname = environment.NODE_ENV === 'production' ? undefined : '127.0.0.1'
const server = serve(
  {
    fetch: createApp(services).fetch,
    port: environment.PORT,
    hostname,
    serverOptions: { requestTimeout: longestUploadMilliseconds },
  },
  ({ port }) => console.log(`Server is ready on port ${port}`),
)

async function purge() {
  await purgeDeleted(services.database).catch(console.error)
  await purgeFiles(services).catch(console.error)
  await purgeComments(services.database).catch(console.error)
  await purgeDeliveries(services.database).catch(console.error)
}

void purge()
const purgeTimer = setInterval(purge, dayMilliseconds)

async function stop() {
  clearInterval(purgeTimer)
  server.close()
  if ('closeAllConnections' in server) server.closeAllConnections()
  await Promise.all(watchers.map((stopWatching) => stopWatching()))
  await services.connection.end()
  process.exit(0)
}

process.once('SIGINT', stop)
process.once('SIGTERM', stop)
