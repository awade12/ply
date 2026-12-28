// A team's place is its turn in the order teams were made, so each keeps its avatar and no two match until 64 teams.
import type { Team } from '../workspace-queries.ts'
import { TeamArt } from './team-art.tsx'

type TeamAvatarProps = { id: string; teams: Team[]; className?: string }

export function TeamAvatar({ id, teams, className = 'size-4' }: TeamAvatarProps) {
  const place = teams.find((team) => team.id === id)?.place ?? 0
  return <TeamArt place={place} className={className} />
}
