// Suggestions only. A person agrees or picks something else on the Sort page.
import type { SortChoice } from '@tracker/contract'
import { z } from 'zod'
import { countWaiting } from '../../../issue/read/count-waiting.ts'
import { listUnsorted } from '../../../sort/list-unsorted.ts'
import { suggestChoice } from '../../../sort/suggest-choice.ts'
import { nameIssue } from '../../place/describe-issue.ts'
import { findPerson, refuse } from '../../place/find-by-name.ts'
import { findIssue } from '../../place/find-issue.ts'
import { chooseTeam, type Place } from '../../place/load-place.ts'
import { answer, changes, issueName, name, reads, type ToolKit, teamCode } from '../tool-kit.ts'

const maxListed = 40
const longestDescription = 1200

const suggestion = z.object({
  issue: issueName,
  answer: z
    .enum(['give', 'ready', 'backlog', 'close'])
    .describe(
      'give: one person should do it now. ready: put it in the running cycle for anyone, or in Todo if there is none. backlog: worth keeping, not now. close: it no longer matters',
    ),
  person: name.optional().describe('Who to give it to. Only with give'),
  inCurrentCycle: z.boolean().default(false).describe('Also put it in the cycle. Only with give'),
  reason: z.string().trim().min(1).max(200).describe('Why, in one short plain sentence'),
})

function readChoice(place: Place, input: z.output<typeof suggestion>): SortChoice {
  if (input.answer !== 'give') return { answer: input.answer }
  if (!input.person) throw refuse(`Say who should get ${input.issue}`)
  const holderId = findPerson(place.people, input.person).id
  return { answer: 'give', holderId, isInCycle: input.inCurrentCycle }
}

function requireSort(place: Place, teamId: string) {
  const team = place.teams.find(({ id }) => id === teamId)
  if (!team?.hasSort) throw refuse(`Sort is turned off for ${team?.name ?? 'this team'}`)
}

export function addSortTools({ server, database, actor, loadPlace }: ToolKit) {
  server.registerTool(
    'list_unsorted',
    {
      title: 'List unsorted issues',
      description: `Open issues of a team that nobody has and that still need a suggestion for the Sort page, up to ${maxListed} at a time. Also shows how much each person is holding.`,
      inputSchema: z.object({ team: teamCode }),
      annotations: reads,
    },
    ({ team }) =>
      answer(async () => {
        const place = await loadPlace()
        const { id: teamId } = chooseTeam(place, team)
        requireSort(place, teamId)
        const [unsorted, holding] = await Promise.all([
          listUnsorted(database, teamId),
          countWaiting(database, actor.organizationId),
        ])
        const open = unsorted.filter((issue) => !issue.suggestion)
        if (open.length === 0) return 'Nothing needs a suggestion.'
        return {
          left: open.length,
          people: place.people.map((person) => ({
            name: person.name,
            holding: holding.find(({ holderId }) => holderId === person.id)?.issueCount ?? 0,
          })),
          issues: open.slice(0, maxListed).map((issue) => ({
            issue: nameIssue(place, issue).name,
            title: issue.title,
            status: issue.status,
            priority: issue.priority,
            createdAt: issue.createdAt,
            description: issue.description.slice(0, longestDescription),
          })),
        }
      }),
  )

  server.registerTool(
    'suggest_sorting',
    {
      title: 'Suggest where issues go',
      description:
        'Suggests an answer for issues on the Sort page. It changes nothing until a person agrees. Call list_unsorted first, and again until nothing is left.',
      inputSchema: z.object({ suggestions: z.array(suggestion).min(1).max(maxListed) }),
      annotations: { ...changes, idempotentHint: true },
    },
    ({ suggestions }) =>
      answer(async () => {
        const place = await loadPlace()
        const ready = []
        for (const input of suggestions) {
          const { id, teamId } = await findIssue(database, actor.organizationId, input.issue)
          requireSort(place, teamId)
          ready.push({ input, issueId: id, choice: readChoice(place, input) })
        }
        const sorted: string[] = []
        for (const { input, issueId, choice } of ready) {
          const { reason } = input
          const isSaved = await suggestChoice(database, actor.id, { issueId, choice, reason })
          if (!isSaved) sorted.push(input.issue)
        }
        const saved = `Saved ${suggestions.length - sorted.length}. They are on the Sort page.`
        return sorted.length > 0 ? `${saved} Already sorted: ${sorted.join(', ')}.` : saved
      }),
  )
}
