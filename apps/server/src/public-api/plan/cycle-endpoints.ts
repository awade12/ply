import { finishCycleInput, startCycleInput } from '@tracker/contract'
import { and, cycle, desc, eq, getTableColumns, team } from '@tracker/database'
import { z } from 'zod'
import { isTeamSeen } from '../../account/limit/team-limit.ts'
import { finishCycle } from '../../cycle/finish-cycle.ts'
import { startCycle } from '../../cycle/start-cycle.ts'
import { defineEndpoint } from '../request/endpoint.ts'
import { everything, id, listOf } from '../request/shapes.ts'
import { cycleShape, showCycle } from './cycle-shape.ts'

const group = 'Cycles'
export const cycleEndpoints = [
  defineEndpoint({
    method: 'get',
    path: '/cycles',
    name: 'listCycles',
    about: 'Lists cycles, newest first. A team’s running cycle has no finishedAt',
    group,
    query: z.strictObject({ teamId: id.optional() }),
    answer: listOf(cycleShape),
    run: async ({ query: { teamId }, database, actor }) => {
      const rows = await database
        .select(getTableColumns(cycle))
        .from(cycle)
        .innerJoin(team, eq(team.id, cycle.teamId))
        .where(
          and(
            eq(team.organizationId, actor.organizationId),
            isTeamSeen(actor.id),
            teamId ? eq(cycle.teamId, teamId) : undefined,
          ),
        )
        .orderBy(desc(cycle.startsOn), desc(cycle.number))
      return everything(rows.map(showCycle))
    },
  }),
  defineEndpoint({
    method: 'post',
    path: '/cycles',
    name: 'startCycle',
    about: 'Starts a cycle for a team that has none running',
    group,
    body: z.strictObject({ teamId: id, ...startCycleInput.shape }),
    answer: cycleShape,
    isNew: true,
    run: async ({ body: { teamId, ...dates }, database, actor }) =>
      showCycle(await startCycle(database, actor.id, teamId, dates)),
  }),
  defineEndpoint({
    method: 'post',
    path: '/cycles/{cycle}/finish',
    name: 'finishCycle',
    about: 'Finishes a cycle and says what happens to its open issues',
    group,
    params: z.object({ cycle: id }),
    body: z.strictObject(finishCycleInput.shape),
    answer: z.object({ next: cycleShape.nullable().describe('The new cycle, if one started') }),
    run: async ({ params, body, database, actor }) => {
      const { next } = await finishCycle(database, actor.id, params.cycle, body)
      return { next: next && showCycle(next) }
    },
  }),
]
