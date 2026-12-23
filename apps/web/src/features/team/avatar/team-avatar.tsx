// Teams come in the order they were made, so each keeps its avatar and no two match until 64 teams.
import type { Team } from '../workspace-queries.ts'
import { TeamArt } from './team-art.tsx'

type TeamAvatarProps = { id: string; teams: Team[]; className?: string }

export function TeamAvatar({ id, teams, className = 'size-4' }: TeamAvatarProps) {
  const place = Math.max(
    0,
    teams.findIndex((team) => team.id === id),
  )
  return <TeamArt place={place} className={className} />
}
