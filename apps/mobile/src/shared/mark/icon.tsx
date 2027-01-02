import { type IconName, iconPaths } from '@tracker/client'
import { Path } from 'react-native-svg'
import { Drawing } from './svg.ts'

type IconProps = { name: IconName; className?: string; weight?: number }

export function Icon({ name, className = 'size-5.5 text-ink', weight = 1.3 }: IconProps) {
  return (
    <Drawing viewBox="0 0 16 16" className={className}>
      <Path
        d={iconPaths[name]}
        fill="none"
        stroke="currentColor"
        strokeWidth={weight}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Drawing>
  )
}
