import { findMonday, longestSummary, moveWeeks } from '@tracker/contract'
import { z } from 'zod'
import { loadRecap } from '../../recap/load-recap.ts'
import { saveSummary } from '../../recap/save-summary.ts'
import { nameIssue } from '../place/describe-issue.ts'
import { refuse } from '../place/find-by-name.ts'
import { chooseTeam, type Place } from '../place/load-place.ts'
import { answer, changes, reads, type ToolKit, teamCode } from './tool-kit.ts'

const day = z.iso
  .date()
  .optional()
  .describe('Any day in the week, like 2026-01-05. Leave it out for the last full week')

function chooseWeek(wanted?: string) {
  const today = new Date().toISOString().slice(0, 10)
  const week = findMonday(wanted ?? moveWeeks(today, -1))
  if (week > today) throw refuse('That week has not started yet')
  return week
}

function chooseRecapTeam(place: Place, code?: string) {
  const { id } = chooseTeam(place, code)
  const team = place.teams.find((each) => each.id === id)
  if (!team?.hasRecap) throw refuse(`Recap is turned off for ${team?.name ?? 'this team'}`)
  return team
}

export function addRecapTools({ server, database, actor, loadPlace }: ToolKit) {
  server.registerTool(
    'read_recap',
    {
      title: 'Read the weekly recap',
      description:
        'What a team finished in one week, how that compares with the weeks before, who has the move now, and what has waited the longest.',
      inputSchema: z.object({ team: teamCode, week: day }),
      annotations: reads,
    },
    ({ team: code, week: wanted }) =>
      answer(async () => {
        const place = await loadPlace()
        const team = chooseRecapTeam(place, code)
        const week = chooseWeek(wanted)
        const input = { week, until: week, timeZone: 'UTC' }
        const recap = await loadRecap(database, team.id, input)
        const findName = (id: string | null) => place.people.find((one) => one.id === id)?.name
        return {
          team: team.name,
          weekStartsOn: week,
          finished: recap.done.map((issue) => ({
            issue: nameIssue(place, { ...issue, teamId: team.id }).name,
            title: issue.title,
            by: findName(issue.holderId),
          })),
          finishedEachWeek: recap.weeks,
          whoHasTheMoveNow: recap.moves.map(({ holderId, count }) => ({
            name: findName(holderId),
            count,
          })),
          openWithNobody: recap.openWithNobody,
          waitingTheLongest: recap.waits.map((issue) => ({
            issue: nameIssue(place, { ...issue, teamId: team.id }).name,
            title: issue.title,
            whoseMove: findName(issue.holderId),
            since: issue.heldSince,
          })),
          summary: recap.summary?.text ?? null,
        }
      }),
  )

  server.registerTool(
    'write_recap',
    {
      title: 'Write the weekly summary',
      description:
        'Saves the short summary at the top of a week’s recap, and replaces the one that was there. Call read_recap first.',
      inputSchema: z.object({
        team: teamCode,
        week: day,
        summary: z
          .string()
          .trim()
          .min(1)
          .max(longestSummary)
          .describe(
            'Two or three short, plain sentences without formatting: what the finished work means for people, and what is slowing the team down. Leave out counts, because the page already shows them',
          ),
      }),
      annotations: { ...changes, idempotentHint: true },
    },
    ({ team: code, week: wanted, summary }) =>
      answer(async () => {
        const place = await loadPlace()
        const team = chooseRecapTeam(place, code)
        const week = chooseWeek(wanted)
        await saveSummary(database, actor.id, { teamId: team.id, week, text: summary })
        return `Saved. It is on the recap at ${place.home}/${team.code}/recap?week=${week}`
      }),
  )
}
