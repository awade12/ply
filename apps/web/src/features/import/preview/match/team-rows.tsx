import { Icon } from '../../../../shared/ui/icon.tsx'
import { TeamAvatar } from '../../../team/avatar/team-avatar.tsx'
import type { Team } from '../../../team/workspace-queries.ts'
import { MatchGroup, MatchRow } from './match-row.tsx'
import { newTeam, type useTeamMatches } from './use-team-matches.ts'

type TeamRowsProps = { matches: ReturnType<typeof useTeamMatches>; teams: Team[] }

export function TeamRows({ matches, teams }: TeamRowsProps) {
  const { linearTeams, readTeam, readNewCode, matchTeam } = matches
  return (
    <MatchGroup title="Teams" hint="Each Linear team gets its own team here.">
      {linearTeams.map((linearTeam) => (
        <MatchRow
          key={linearTeam.code}
          name={linearTeam.name}
          count={linearTeam.count}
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
            {
              value: null,
              label: 'Leave behind',
              mark: <Icon name="close" className="text-ink-muted" />,
            },
          ]}
          onChoose={(choice) => matchTeam(linearTeam, choice)}
        />
      ))}
    </MatchGroup>
  )
}
