// The light of a page is its icon's colors, spread out and blurred. Pure yellow turns muddy on black, so warm icons lean on orange and rose.
import type { PageIcon } from '@tracker/contract'
import type { DocumentSummary } from '../../api/work.ts'

type Light = [back: string, right: string, left: string]

const dusk: Light = ['fill-art-rose', 'fill-art-orange', 'fill-art-plum']
const ember: Light = ['fill-art-orange', 'fill-art-rose', 'fill-art-brick']
const lagoon: Light = ['fill-art-blue', 'fill-art-aqua', 'fill-art-navy']
const forest: Light = ['fill-art-green', 'fill-art-aqua', 'fill-art-sea']
const orchid: Light = ['fill-art-violet', 'fill-art-pink', 'fill-art-navy']
const petal: Light = ['fill-art-pink', 'fill-art-orange', 'fill-art-violet']

export const pageLights: Record<PageIcon, Light> = {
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

export type PageLook = Pick<DocumentSummary, 'icon' | 'hasCover' | 'coverImageId'>

export function readLightKey({ icon, hasCover, coverImageId }: PageLook) {
  if (!hasCover) return undefined
  return coverImageId ?? icon ?? undefined
}
