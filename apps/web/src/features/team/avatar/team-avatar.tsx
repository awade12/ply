// Teams come in the order they were made, so each keeps its avatar and no two match until 64 teams.
import type { Team } from '../workspace-queries.ts'
import { palettes, shapes } from './avatar-art.ts'

type TeamAvatarProps = { id: string; teams: Team[]; className?: string }

export function TeamAvatar({ id, teams, className = 'size-4' }: TeamAvatarProps) {
  const place = Math.max(
    0,
    teams.findIndex((team) => team.id === id),
  )
  const round = Math.floor(place / shapes.length)
  const paths = shapes[place % shapes.length] ?? shapes[0]
  const [back, ...fronts] = palettes[(place + round) % palettes.length] ?? palettes[0]
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" className={`shrink-0 rounded-full ${className}`}>
      <path d="M0 0H40V40H0Z" className={back} />
      {paths.map((path, index) => (
        <path key={path} d={path} className={fronts[index]} />
      ))}
    </svg>
  )
}
