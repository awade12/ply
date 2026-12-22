// People can always change an issue. An agent waits its turn, and the row lock means a person who takes the issue back always wins.
import {
  agent,
  and,
  type Database,
  eq,
  isNull,
  issue,
  member,
  type Transaction,
  user,
} from '@tracker/database'
import { passIssue } from '../../issue/change/pass-issue.ts'
import type { Actor } from '../actor.ts'
import { findPerson, refuse } from '../place/find-by-name.ts'
import { findIssue } from '../place/find-issue.ts'

type Turn = Awaited<ReturnType<typeof findIssue>> & { passerId: string | null }

export function takeTurn<Result>(
  database: Database,
  { id, organizationId, agent: ownKey }: Actor,
  name: string,
  work: (transaction: Transaction, turn: Turn) => Promise<Result>,
) {
  return database.transaction(async (transaction) => {
    const found = await findIssue(transaction, organizationId, name)
    const [locked] = await transaction
      .select({ holderId: issue.holderId, passerId: issue.passerId })
      .from(issue)
      .where(eq(issue.id, found.id))
      .for('update')
    if (!locked) throw refuse(`There is no issue called ${name}`)
    if (ownKey && locked.holderId && locked.holderId !== id) {
      throw refuse('It is someone else’s move on this issue, so you cannot change it')
    }
    return work(transaction, { ...found, passerId: locked.passerId })
  })
}

const listPeople = (transaction: Transaction, organizationId: string) =>
  transaction
    .select({ id: user.id, name: user.name })
    .from(member)
    .innerJoin(user, eq(user.id, member.userId))
    .leftJoin(agent, eq(agent.userId, user.id))
    .where(and(eq(member.organizationId, organizationId), isNull(agent.userId)))

export function passToPerson(
  database: Database,
  actor: Actor,
  name: string,
  { note, to }: { note: string; to?: string },
) {
  return takeTurn(database, actor, name, async (transaction, { id: issueId, passerId }) => {
    const people = await listPeople(transaction, actor.organizationId)
    const person = to
      ? findPerson(people, to)
      : (people.find(({ id }) => id === passerId && id !== actor.id) ??
        people.find(({ id }) => id === actor.agent?.responsibleId))
    if (!person) throw refuse('Say who to pass it to')
    await passIssue(transaction, actor.id, issueId, { holderId: person.id, nextStep: note })
    return `Passed to ${person.name}.`
  })
}
