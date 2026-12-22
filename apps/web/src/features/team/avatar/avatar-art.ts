// Drawn on a 40 by 40 square that is cut to a circle.
export const shapes = [
  ['M0 40A20 20 0 0 1 40 40Z', 'M20 0H40V20A20 20 0 0 1 20 0Z'],
  ['M0 0L40 20L0 40Z', 'M0 12L24 20L0 28Z'],
  ['M20 0A20 20 0 0 1 20 40Z', 'M20 10A10 10 0 0 0 20 30Z'],
  ['M0 24Q20 6 40 24V40H0Z', 'M10 40A10 10 0 0 1 30 40Z'],
  ['M0 20Q10 12 20 20T40 20V40H0Z', 'M0 30Q10 22 20 30T40 30V40H0Z'],
  ['M0 14L14 0H30L0 30Z', 'M10 40L40 10V26L26 40Z'],
  ['M20 4A16 16 0 0 1 20 36A16 16 0 0 1 20 4Z', 'M20 12A8 8 0 0 1 20 28A8 8 0 0 1 20 12Z'],
  ['M0 0H20V20H0Z M20 20H40V40H20Z', 'M20 20A20 20 0 0 1 40 0V20Z'],
] as const

export const palettes = [
  ['fill-art-rose', 'fill-art-sun', 'fill-art-plum'],
  ['fill-art-blue', 'fill-art-aqua', 'fill-art-navy'],
  ['fill-art-violet', 'fill-art-pink', 'fill-art-blush'],
  ['fill-art-orange', 'fill-art-brick', 'fill-art-sand'],
  ['fill-art-green', 'fill-art-sea', 'fill-art-lime'],
  ['fill-art-sun', 'fill-art-orange', 'fill-art-rose'],
  ['fill-art-navy', 'fill-art-violet', 'fill-art-aqua'],
  ['fill-art-aqua', 'fill-art-green', 'fill-art-sea'],
] as const
