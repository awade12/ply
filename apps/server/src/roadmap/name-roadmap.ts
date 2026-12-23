// The name in a public roadmap's link. No two teams on this server share one, so it can stand on its own.
import { maxRoadmapName } from '@tracker/contract'
import { and, eq, ne, type Transaction, team } from '@tracker/database'
import { HTTPException } from 'hono/http-exception'

const suffixLength = 5

async function isTaken(transaction: Transaction, teamId: string, name: string) {
  const isOther = and(eq(team.roadmapName, name), ne(team.id, teamId))
  return (await transaction.$count(team, isOther)) > 0
}

export async function requireFreeName(transaction: Transaction, teamId: string, name: string) {
  if (await isTaken(transaction, teamId, name)) {
    throw new HTTPException(409, { message: 'Another roadmap has this link. Try a different one' })
  }
}

export async function nameRoadmap(transaction: Transaction, teamId: string) {
  const [home] = await transaction.select().from(team).where(eq(team.id, teamId))
  if (!home || home.roadmapName) return
  const words = home.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, maxRoadmapName - suffixLength - 1)
    .replace(/^-|-$/g, '')
  const plain = words || home.code.toLowerCase()
  const roadmapName = (await isTaken(transaction, teamId, plain))
    ? `${plain}-${crypto.randomUUID().slice(0, suffixLength)}`
    : plain
  await transaction.update(team).set({ roadmapName }).where(eq(team.id, teamId))
}
