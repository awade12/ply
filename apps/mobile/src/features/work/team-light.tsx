import { palettes, shapes } from '@tracker/client'
import type { SharedValue } from 'react-native-reanimated'
import { SoftLight } from '../../shared/look/soft-light.tsx'
import { Shape } from '../../shared/mark/svg.ts'

type TeamLightProps = { place: number; scrolled: SharedValue<number> }

export function TeamLight({ place, scrolled }: TeamLightProps) {
  const round = Math.floor(place / shapes.length)
  const paths = shapes[place % shapes.length] ?? shapes[0]
  const [back, ...fronts] = palettes[(place + round) % palettes.length] ?? palettes[0]
  return (
    <SoftLight viewBox="0 0 40 30" blur={14} scrolled={scrolled}>
      <Shape d="M-20 -20H60V60H-20Z" className={back} />
      {paths.map((path, index) => (
        <Shape key={path} d={path} className={fronts[index]} />
      ))}
    </SoftLight>
  )
}
