import { agent, and, asc, eq, member, organization, team, user } from '@tracker/database'
import { z } from 'zod'
import { notFound, requireImage } from '../../account/access.ts'
import { isTeamSeen } from '../../account/limit/team-limit.ts'
import { listMoves } from '../../issue/read/list-moves.ts'
import { issueShape, loadNames, showIssue } from '../issue/issue-shape.ts'
import { defineEndpoint } from '../request/endpoint.ts'
import { everything, formatMoment, id, listOf, moment, personId } from '../request/shapes.ts'

const group = 'Workspace'

const mentionShape = z.object({
  commentId: z.string(),
  issueKey: z.string(),
  authorId: personId.nullable(),
  text: z.string().describe('Markdown'),
  createdAt: moment,
})

export const workspaceEndpoints = [
  defineEndpoint({
    method: 'get',
    path: '/workspace',
    name: 'getWorkspace',
    about: 'The workspace this key opens, and the person it works as',
    group,
    answer: z.object({
      id: z.string(),
      name: z.string(),
      url: z.url(),
      you: z.object({ id: personId, name: z.string() }),
    }),
    run: async (caller) => {
      const { organizationId, id: userId, name } = caller.actor
      const { url } = await loadNames(caller)
      const [found] = await caller.database
        .select({ name: organization.name })
        .from(organization)
        .where(eq(organization.id, organizationId))
      if (!found) throw notFound()
      return { id: organizationId, name: found.name, url, you: { id: userId, name } }
    },
  }),
  defineEndpoint({
    method: 'get',
    path: '/teams',
    name: 'listTeams',
    about: 'Lists every team',
    group,
    answer: listOf(z.object({ id, code: z.string(), name: z.string() }).meta({ id: 'Team' })),
    run: async ({ database, actor }) =>
      everything(
        await database
          .select({ id: team.id, code: team.code, name: team.name })
          .from(team)
          .where(and(eq(team.organizationId, actor.organizationId), isTeamSeen(actor.id)))
          .orderBy(asc(team.createdAt), asc(team.id)),
      ),
  }),
  defineEndpoint({
    method: 'get',
    path: '/people',
    name: 'listPeople',
    about: 'Lists the people and agents who can hold an issue',
    group,
    answer: listOf(
      z.object({ id: personId, name: z.string(), isAgent: z.boolean() }).meta({ id: 'Person' }),
    ),
    run: async ({ database, actor }) => {
      const rows = await database
        .select({ id: user.id, name: user.name, agentId: agent.userId })
        .from(member)
        .innerJoin(user, eq(user.id, member.userId))
        .leftJoin(agent, eq(agent.userId, user.id))
        .where(eq(member.organizationId, actor.organizationId))
        .orderBy(asc(member.createdAt), asc(user.id))
      return everything(rows.map(({ agentId, ...person }) => ({ ...person, isAgent: !!agentId })))
    },
  }),
  defineEndpoint({
    method: 'get',
    path: '/moves',
    name: 'listMoves',
    about: 'What is your move, what will be, and what you are waiting on. Longest wait first',
    group,
    answer: z.object({
      yours: z.array(issueShape),
      notYet: z.array(issueShape).describe('Yours, but waiting on another issue'),
      waiting: z.array(issueShape).describe('Issues you passed to someone else'),
      mentions: z.array(mentionShape).describe('Comments that ask you for an answer'),
    }),
    run: async (caller) => {
      const { database, actor } = caller
      const [moves, names] = await Promise.all([
        listMoves(database, actor.organizationId, actor.id),
        loadNames(caller),
      ])
      const show = (items: typeof moves.yours) => items.map(({ issue }) => showIssue(issue, names))
      return {
        yours: show(moves.yours),
        notYet: show(moves.notYet),
        waiting: show(moves.waiting),
        mentions: moves.mentions.map(({ commentId, teamCode, number, actorId, ...rest }) => ({
          ...rest,
          commentId: String(commentId),
          issueKey: `${teamCode}-${number}`,
          authorId: actorId,
          createdAt: formatMoment(rest.createdAt),
        })),
      }
    },
  }),
  defineEndpoint({
    method: 'get',
    path: '/images/{image}',
    name: 'getImage',
    about: 'Downloads a picture. In Markdown its address is /api/images/ and its id',
    group,
    params: z.object({ image: id }),
    sendsFile: 'image/*',
    run: async ({ params, database, actor }) => {
      const { image } = await requireImage(database, params.image, actor.id)
      return new Response(image.bytes, { headers: { 'content-type': image.type } })
    },
  }),
]
