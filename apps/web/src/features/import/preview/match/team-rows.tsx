import { Button } from '../../../../shared/ui/button.tsx'
import { Icon } from '../../../../shared/ui/icon.tsx'
import { TeamAvatar } from '../../../team/avatar/team-avatar.tsx'
import type { Team } from '../../../team/workspace-queries.ts'
import { MatchGroup, MatchRow } from './match-row.tsx'
import { newTeam, type useTeamMatches } from './use-team-matches.ts'

type TeamRowsProps = { matches: ReturnType<typeof useTeamMatches>; teams: Team[] }

export function TeamRows({ matches, teams }: TeamRowsProps) {
  const { linearTeams, pickedTeams, isPicked, readTeam, readNewCode } = matches
  const { matchTeam, pickTeam, pickAll } = matches
  const canPick = linearTeams.length > 1
  const hasAll = pickedTeams.length === linearTeams.length
  return (
    <MatchGroup
      title="Teams"
      hint={
        canPick
          ? 'Pick the ones to bring in. Each gets its own team here.'
          : 'Each Linear team gets its own team here.'
      }
      action={
        canPick && (
          <Button look="bare" className="-mr-3" onClick={() => pickAll(!hasAll)}>
            {hasAll ? 'Pick none' : 'Pick all'}
          </Button>
        )
      }
    >
      {linearTeams.map((linearTeam) => (
        <MatchRow
          key={linearTeam.code}
          name={linearTeam.name}
          count={linearTeam.count}
          isPicked={isPicked(linearTeam)}
          onPick={canPick ? (isWanted) => pickTeam(linearTeam, isWanted) : undefined}
          selected={readTeam(linearTeam)}
          choices={[
            {
              value: newTeam,
              label: `New team, ${readNewCode(linearTeam)}`,
              mark: <Icon name="plus" className="text-ink-muted" />,
            },
            ...teams.map(({ id, name }) => ({
              value: id,
              label: name,
              mark: <TeamAvatar id={id} teams={teams} />,
            })),
          ]}
          onChoose={(choice) => matchTeam(linearTeam, choice)}
        />
      ))}
    </MatchGroup>
  )
}
