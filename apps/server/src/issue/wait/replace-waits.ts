// Only one person in a workspace adds waits at a time, so two changes can never close a circle together.
import {
  and,
  eq,
  inArray,
  isNull,
  issue,
  issueWait,
  sql,
  type Transaction,
  team,
} from '@tracker/database'
import { HTTPException } from 'hono/http-exception'
import { isWaiting } from './waits-on.ts'

type Waiter = { id: string; organizationId: string }

const refuse = (message: string) => new HTTPException(422, { message })

async function readIsWaiting(transaction: Transaction, issueId: string) {
  const [found] = await transaction
    .select({ isWaiting })
    .from(issue)
    .innerJoin(team, eq(team.id, issue.teamId))
    .where(eq(issue.id, issueId))
  return found?.isWaiting ?? false
}

export async function addWaits(
  transaction: Transaction,
  { id, organizationId }: Waiter,
  waitsOnIds: string[],
) {
  if (waitsOnIds.length === 0) return
  await transaction.execute(sql`select pg_advisory_xact_lock(hashtext(${organizationId}))`)
  const found = await transaction
    .select({ id: issue.id })
    .from(issue)
    .innerJoin(team, eq(team.id, issue.teamId))
    .where(
      and(
        inArray(issue.id, waitsOnIds),
        eq(team.organizationId, organizationId),
        isNull(issue.deletedAt),
      ),
    )
  if (found.length !== waitsOnIds.length) throw refuse('That issue is not in this workspace')

  const circle = await transaction.execute(sql`
    with recursive chain(id) as (
      select ${issue.id} from ${issue} where ${inArray(issue.id, waitsOnIds)}
      union
      select ${issueWait.waitsOnId} from ${issueWait} inner join chain on ${issueWait.issueId} = chain.id
    )
    select 1 from chain where id = ${id}`)
  if (circle.length > 0) throw refuse('Those issues would be waiting on each other')

  await transaction
    .insert(issueWait)
    .values(waitsOnIds.map((waitsOnId) => ({ issueId: id, waitsOnId })))
}

export async function replaceWaits(transaction: Transaction, waiter: Waiter, wantedIds: string[]) {
  const wanted = [...new Set(wantedIds)]
  const wasWaiting = await readIsWaiting(transaction, waiter.id)
  const saved = await transaction
    .select({ id: issue.id })
    .from(issueWait)
    .innerJoin(issue, eq(issue.id, issueWait.waitsOnId))
    .where(and(eq(issueWait.issueId, waiter.id), isNull(issue.deletedAt)))
  const savedIds = saved.map(({ id }) => id)
  const removed = savedIds.filter((id) => !wanted.includes(id))
  const added = wanted.filter((id) => !savedIds.includes(id))
  if (removed.length > 0) {
    await transaction
      .delete(issueWait)
      .where(and(eq(issueWait.issueId, waiter.id), inArray(issueWait.waitsOnId, removed)))
  }
  await addWaits(transaction, waiter, added)
  return {
    hasChanged: removed.length + added.length > 0,
    isFreed: wasWaiting && !(await readIsWaiting(transaction, waiter.id)),
  }
}
