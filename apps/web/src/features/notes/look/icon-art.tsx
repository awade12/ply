import { type ArtShape, artPaints, iconArt } from '@tracker/client'
import type { PageIcon } from '@tracker/contract'

function drawShape(shape: ArtShape, key: number) {
  const className = artPaints[shape.paint]
  if (shape.kind === 'dot') {
    const [cx, cy] = shape.at
    return <circle key={key} cx={cx} cy={cy} r={shape.r} strokeWidth="0" className={className} />
  }
  if (shape.kind === 'block') {
    const [x, y, width, height] = shape.box
    const place = { x, y, width, height, rx: shape.round ?? 0 }
    return <rect key={key} {...place} strokeWidth="0" className={className} />
  }
  if (shape.kind === 'line') {
    return (
      <path
        key={key}
        d={shape.d}
        strokeWidth={shape.width}
        strokeLinecap="round"
        className={`${className} fill-none`}
      />
    )
  }
  return (
    <path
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
    <svg viewBox="0 0 20 20" aria-hidden="true" className={`shrink-0 ${className}`}>
      {iconArt[icon].map(drawShape)}
    </svg>
  )
}
