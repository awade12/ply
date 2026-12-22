// The keys that sign connections are locked with AUTH_SECRET. After that secret changes they can't be opened,
// and nobody could connect. Removing them lets Better Auth make a new one.
import { type Database, eq, jwks } from '@tracker/database'
import { symmetricDecrypt } from 'better-auth/crypto'

const canOpen = (secret: string, privateKey: string) =>
  symmetricDecrypt({ key: secret, data: JSON.parse(privateKey) }).then(
    () => true,
    () => false,
  )

export async function forgetUnreadableKeys(database: Database, secret: string) {
  for (const { id, privateKey } of await database.select().from(jwks)) {
    if (!(await canOpen(secret, privateKey))) await database.delete(jwks).where(eq(jwks.id, id))
  }
}
