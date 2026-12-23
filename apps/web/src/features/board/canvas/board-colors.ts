// A drawing keeps its own colors, so they're read from the theme when something is drawn.
export const noteColors = [
  { color: 'note-sun', name: 'Yellow', fill: 'bg-note-sun' },
  { color: 'note-pink', name: 'Pink', fill: 'bg-note-pink' },
  { color: 'note-aqua', name: 'Aqua', fill: 'bg-note-aqua' },
  { color: 'note-violet', name: 'Violet', fill: 'bg-note-violet' },
] as const

export const penColors = [
  { color: 'ink', name: 'White', fill: 'bg-ink' },
  ...noteColors.slice(0, 3),
  { color: 'tag-blue', name: 'Blue', fill: 'bg-tag-blue' },
] as const

export type BoardColor = (typeof noteColors | typeof penColors)[number]['color']

export const readColor = (color: BoardColor | 'selected' | 'canvas') =>
  getComputedStyle(document.documentElement).getPropertyValue(`--color-${color}`).trim()
