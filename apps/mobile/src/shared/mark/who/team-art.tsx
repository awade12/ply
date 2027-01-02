import { palettes, shapes } from '@tracker/client'
import { View } from 'react-native'
import { Drawing, Shape } from '../svg.ts'

type TeamArtProps = { place: number; className: string }

export function TeamArt({ place, className }: TeamArtProps) {
  const round = Math.floor(place / shapes.length)
  const paths = shapes[place % shapes.length] ?? shapes[0]
  const [back, ...fronts] = palettes[(place + round) % palettes.length] ?? palettes[0]
  return (
    <View className={`shrink-0 overflow-hidden rounded-full ${className}`}>
      <Drawing viewBox="0 0 40 40" className="size-full">
        <Shape d="M0 0H40V40H0Z" className={back} />
        {paths.map((path, index) => (
          <Shape key={path} d={path} className={fronts[index]} />
        ))}
      </Drawing>
    </View>
  )
}
