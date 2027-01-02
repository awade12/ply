import { type ArtShape, artPaints, iconArt } from '@tracker/client'
import type { PageIcon } from '@tracker/contract'
import { Box, Dot, Drawing, Shape } from '../../../shared/mark/svg.ts'

function drawShape(shape: ArtShape, key: number) {
  const className = artPaints[shape.paint]
  if (shape.kind === 'dot') {
    const [cx, cy] = shape.at
    return <Dot key={key} cx={cx} cy={cy} r={shape.r} strokeWidth={0} className={className} />
  }
  if (shape.kind === 'block') {
    const [x, y, width, height] = shape.box
    const place = { x, y, width, height, rx: shape.round ?? 0 }
    return <Box key={key} {...place} strokeWidth={0} className={className} />
  }
  if (shape.kind === 'line') {
    return (
      <Shape
        key={key}
        d={shape.d}
        strokeWidth={shape.width}
        strokeLinecap="round"
        fillOpacity={0}
        className={className}
      />
    )
  }
  return (
    <Shape
      key={key}
      d={shape.d}
      strokeWidth={shape.soft ?? 0}
      strokeLinejoin="round"
      className={className}
    />
  )
}

export function IconArt({ icon, className }: { icon: PageIcon; className: string }) {
  return (
    <Drawing viewBox="0 0 20 20" className={className}>
      {iconArt[icon].map(drawShape)}
    </Drawing>
  )
}
