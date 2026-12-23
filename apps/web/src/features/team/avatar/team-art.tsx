import { palettes, shapes } from './avatar-art.ts'

export function TeamArt({ place, className }: { place: number; className: string }) {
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
