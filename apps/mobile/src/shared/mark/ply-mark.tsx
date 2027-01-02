import { Drawing, Shape } from './svg.ts'

export const leftHalf = 'M30.5 8a19 19 0 0 0 0 38z'
export const rightHalf = 'M33.5 18a19 19 0 0 1 0 38z'

type PlyMarkProps = { className: string; left?: string; right?: string }

export function PlyMark({ className, left = 'fill-ink', right = 'fill-accent' }: PlyMarkProps) {
  return (
    <Drawing viewBox="11 7 42 50" className={className}>
      <Shape d={leftHalf} className={left} />
      <Shape d={rightHalf} className={right} />
    </Drawing>
  )
}
