import { type LinearIssue, planImport } from '@tracker/contract'
import { Avatar } from '../../../shared/ui/avatar.tsx'
import { Button } from '../../../shared/ui/button.tsx'
import { Icon } from '../../../shared/ui/icon.tsx'
import type { IssueContext } from '../../issue/data/issue-context.ts'
import { statusChoices } from '../../issue/marks/choices.tsx'
import { listHolders } from '../../person/describe-person.ts'
import { useImport } from '../use-import.ts'
import { countIssues } from './count-issues.ts'
import { ImportResult } from './import-result.tsx'
import { MatchGroup, MatchRow } from './match/match-row.tsx'
import { TeamRows } from './match/team-rows.tsx'
import { useMatches } from './match/use-matches.ts'
import { newTeam, useTeamMatches } from './match/use-team-matches.ts'

type ImportPreviewProps = {
  fileName: string
  source: LinearIssue[]
  context: IssueContext
  startTeam?: string
  onChooseFile: () => void
}

const longestTeamName = 60

export function ImportPreview(props: ImportPreviewProps) {
  const { fileName, source, context, startTeam, onChooseFile } = props
  const { workspace } = context
  const { teams, people } = workspace
  const teamMatches = useTeamMatches(source, teams, startTeam)
  const { pickedTeams } = teamMatches
  const pickedCodes = new Set(pickedTeams.map(({ code }) => code))
  const chosen = source.filter(({ teamCode }) => pickedCodes.has(teamCode))
  const matches = useMatches(chosen, workspace.id)
  const { readStatus } = matches
  const holders = listHolders(people, pickedTeams.map(teamMatches.readTeam))
  const readPerson = (name: string) =>
    holders.find(({ id }) => id === matches.readPerson(name))?.id ?? null
  const plan = planImport(chosen, { readStatus, readPerson })
  const send = useImport(workspace.id)
  if (send.data) return <ImportResult results={send.data} workspace={workspace} />

  function bringIn() {
    const destinations = pickedTeams.map((team) => {
      const choice = teamMatches.readTeam(team)
      return {
        linearCode: team.code,
        teamId: choice === newTeam ? null : choice,
        newTeam: {
          name: team.name.slice(0, longestTeamName),
          code: teamMatches.readNewCode(team),
        },
      }
    })
    send.mutate({ plan, destinations })
  }

  const leftBehind = source.length - plan.issues.length
  const notes = [
    leftBehind > 0 && `${countIssues(leftBehind)} will be left behind.`,
    plan.shortenedCount > 0 &&
      `${countIssues(plan.shortenedCount)} will be shortened, because the title or description is too long.`,
    'Comments, files, cycles and estimates don’t come along.',
  ].filter(Boolean)
  const personChoices = [
    ...holders.map((person) => ({
      value: person.id,
      label: person.name,
      mark: <Avatar person={person} />,
    })),
    { value: null, label: 'No one yet', mark: <Avatar /> },
  ]
  const issueChoices = [
    ...statusChoices,
    { value: null, label: 'Leave behind', mark: <Icon name="close" className="text-ink-muted" /> },
  ]

  return (
    <fieldset disabled={send.isPending} className="flex min-w-0 flex-col gap-8">
      <div className="flex items-center gap-3 text-sm">
        <Icon name="document" className="text-ink-soft" />
        <span className="min-w-0 truncate">{fileName}</span>
        <span className="shrink-0 font-normal text-ink-muted">{countIssues(source.length)}</span>
        <Button look="bare" className="-mr-3 ml-auto shrink-0" onClick={onChooseFile}>
          Change file
        </Button>
      </div>
      <TeamRows matches={teamMatches} teams={teams} />
      {pickedTeams.length > 0 && (
        <MatchGroup title="Statuses">
          {matches.statusNames.map(({ name, count }) => (
            <MatchRow
              key={name}
              name={name || 'No status'}
              count={count}
              selected={readStatus(name)}
              choices={issueChoices}
              onChoose={(status) => matches.matchStatus(name, status)}
            />
          ))}
        </MatchGroup>
      )}
      {matches.personNames.length > 0 && (
        <MatchGroup title="People" hint="Whoever it was assigned to gets the move.">
          {matches.personNames.map(({ name, count }) => (
            <MatchRow
              key={name}
              name={name}
              count={count}
              selected={readPerson(name)}
              choices={personChoices}
              onChoose={(personId) => matches.matchPerson(name, personId)}
            />
          ))}
        </MatchGroup>
      )}
      <div>
        <p className="mb-4 font-normal text-ink-muted">
          {pickedTeams.length > 0 ? notes.join(' ') : 'Pick at least one team.'}
        </p>
        {send.error && (
          <p role="alert" className="mb-3 text-danger">
            {send.error.message} What already arrived won’t be added twice.
          </p>
        )}
        <Button look="main" disabled={plan.issues.length === 0 || send.isPending} onClick={bringIn}>
          {send.isPending
            ? `Bringing in ${send.sentCount.toLocaleString()} of ${plan.issues.length.toLocaleString()}`
            : `Bring in ${countIssues(plan.issues.length)}`}
        </Button>
      </div>
    </fieldset>
  )
}
