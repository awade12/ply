// Boards start with shapes, and notes only get it when someone picks it.
// New notes take the first icon that is used least, so neighbours in this list look different on purpose.
export const pageIcons = [
  'flag',
  'house',
  'people',
  'pencil',
  'cup',
  'book',
  'star',
  'coin',
  'flower',
  'bulb',
  'leaf',
  'wave',
  'moon',
  'heart',
  'mountain',
  'bolt',
  'key',
  'chat',
  'box',
  'gem',
  'ring',
  'chart',
  'cloud',
  'rocket',
  'shapes',
] as const

export type PageIcon = (typeof pageIcons)[number]

export const boardIcon: PageIcon = 'shapes'
