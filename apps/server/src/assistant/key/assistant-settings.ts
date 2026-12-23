import { chatModel, type UpdateAssistantInput, usualChatModel } from '@tracker/contract'
import { and, type Database, eq, member } from '@tracker/database'
import { notFound } from '../../account/access.ts'
import type { Services } from '../../services.ts'
import { findAssistantKey, shareAssistantKey } from './assistant-key.ts'

type Person = { organizationId: string; userId: string }

const isPerson = ({ organizationId, userId }: Person) =>
  and(eq(member.organizationId, organizationId), eq(member.userId, userId))

export async function readChoices(database: Database, person: Person) {
  const [found] = await database
    .select({ asksFirst: member.assistantAsksFirst, model: member.assistantModel })
    .from(member)
    .where(isPerson(person))
  if (!found) throw notFound()
  const model = chatModel.safeParse(found.model).data ?? usualChatModel
  return { asksFirst: found.asksFirst, model }
}

export async function readAssistantSettings(services: Services, person: Person) {
  const choices = await readChoices(services.database, person)
  const key = await findAssistantKey(services, person)
  const isOwn = key?.ownerId === person.userId
  return {
    ...choices,
    isReady: Boolean(key),
    hasOwnKey: isOwn,
    isShared: isOwn && key.isShared,
    sharedBy: key && !isOwn ? key.ownerName : null,
  }
}

export async function changeAssistantSettings(
  database: Database,
  person: Person,
  { isShared, asksFirst, model }: UpdateAssistantInput,
) {
  if (isShared !== undefined) await shareAssistantKey(database, person, isShared)
  if (asksFirst !== undefined || model !== undefined) {
    await database
      .update(member)
      .set({ assistantAsksFirst: asksFirst, assistantModel: model })
      .where(isPerson(person))
  }
}
