// The light of a page is its icon's colors, spread out and blurred. Pure yellow turns muddy on black, so warm icons lean on orange and rose.
import type { PageIcon } from '@tracker/contract'
import type { DocumentSummary } from '../../document/documents-query.ts'

type Light = [back: string, right: string, left: string]

const dusk: Light = ['fill-art-rose', 'fill-art-orange', 'fill-art-plum']
const ember: Light = ['fill-art-orange', 'fill-art-rose', 'fill-art-brick']
const lagoon: Light = ['fill-art-blue', 'fill-art-aqua', 'fill-art-navy']
const forest: Light = ['fill-art-green', 'fill-art-aqua', 'fill-art-sea']
const orchid: Light = ['fill-art-violet', 'fill-art-pink', 'fill-art-navy']
const petal: Light = ['fill-art-pink', 'fill-art-orange', 'fill-art-violet']

const lights: Record<PageIcon, Light> = {
  flag: dusk,
  house: dusk,
  people: orchid,
  pencil: ember,
  cup: lagoon,
  book: orchid,
  star: ember,
  coin: forest,
  flower: petal,
  bulb: ember,
  leaf: forest,
  wave: lagoon,
  moon: orchid,
  heart: dusk,
  mountain: ['fill-art-violet', 'fill-art-blue', 'fill-art-plum'],
  bolt: ember,
  key: ember,
  chat: forest,
  box: ember,
  gem: lagoon,
  ring: orchid,
  chart: forest,
  cloud: petal,
  rocket: petal,
  shapes: lagoon,
}

type PageLook = Pick<DocumentSummary, 'icon' | 'hasCover' | 'coverImageId'>

export function readLightKey({ icon, hasCover, coverImageId }: PageLook) {
  if (!hasCover) return undefined
  return coverImageId ?? icon ?? undefined
}

export function IconLight({ icon, className }: { icon: PageIcon; className: string }) {
  const [back, right, left] = lights[icon]
  return (
    <svg
      viewBox="0 0 142 76"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={`block ${className}`}
    >
      <path d="M0 0H142V76H0Z" className={back} />
      <circle cx="113" cy="33" r="30" className={right} />
      <circle cx="23" cy="48" r="33" className={left} />
    </svg>
  )
}

export function PageLight({ page, className }: { page: PageLook; className: string }) {
  const { icon, coverImageId } = page
  if (coverImageId) {
    return (
      <img src={`/api/images/${coverImageId}`} alt="" className={`object-cover ${className}`} />
    )
  }
  return icon && <IconLight icon={icon} className={className} />
}
