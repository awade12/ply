// Every icon is a few flat shapes in the art colors, on a 20 by 20 canvas. Each app draws them its own way.
import type { PageIcon } from '@tracker/contract'

export const artPaints = {
  rose: 'fill-art-rose stroke-art-rose',
  sun: 'fill-art-sun stroke-art-sun',
  plum: 'fill-art-plum stroke-art-plum',
  blue: 'fill-art-blue stroke-art-blue',
  aqua: 'fill-art-aqua stroke-art-aqua',
  violet: 'fill-art-violet stroke-art-violet',
  pink: 'fill-art-pink stroke-art-pink',
  blush: 'fill-art-blush stroke-art-blush',
  orange: 'fill-art-orange stroke-art-orange',
  green: 'fill-art-green stroke-art-green',
  sand: 'fill-art-sand stroke-art-sand',
  sea: 'fill-art-sea stroke-art-sea',
}

type Paint = keyof typeof artPaints

export type ArtShape =
  | { kind: 'shape'; d: string; paint: Paint; soft?: number }
  | { kind: 'dot'; at: [number, number]; r: number; paint: Paint }
  | { kind: 'block'; box: [number, number, number, number]; round?: number; paint: Paint }
  | { kind: 'line'; d: string; paint: Paint; width: number }

const star =
  'M10 2.5L12.4 7.4L17.8 8.1L13.9 11.9L14.8 17.3L10 14.7L5.2 17.3L6.1 11.9L2.2 8.1L7.6 7.4Z'

export const iconArt: Record<PageIcon, ArtShape[]> = {
  shapes: [
    { kind: 'block', box: [2.5, 3, 9, 9], round: 1.8, paint: 'sun' },
    { kind: 'dot', at: [13.2, 12.8], r: 4.8, paint: 'blue' },
  ],
  flag: [
    { kind: 'shape', d: 'M5 3H17L14 7.5L17 12H5Z', paint: 'rose', soft: 1 },
    { kind: 'block', box: [3, 2, 2.4, 16], round: 1.2, paint: 'orange' },
  ],
  house: [
    { kind: 'block', box: [4, 9, 12, 9], round: 1.5, paint: 'sun' },
    { kind: 'shape', d: 'M10 2.5L18 9.5H2Z', paint: 'rose', soft: 1.4 },
    { kind: 'block', box: [8, 12.5, 4, 5.5], paint: 'plum' },
  ],
  people: [
    { kind: 'dot', at: [7.5, 10], r: 5.5, paint: 'violet' },
    { kind: 'dot', at: [14, 10], r: 4.5, paint: 'pink' },
  ],
  pencil: [
    { kind: 'shape', d: 'M12.5 3L17 7.5L7.5 17L2.5 17.5L3 12.5Z', paint: 'orange', soft: 1 },
    { kind: 'shape', d: 'M3 12.5L7.5 17L2.5 17.5Z', paint: 'blush', soft: 1 },
  ],
  cup: [
    { kind: 'line', d: 'M14 6H14.5A3 3 0 0 1 14.5 12H13.5', paint: 'aqua', width: 1.8 },
    { kind: 'shape', d: 'M3 5H14V12A5 5 0 0 1 9 17H8A5 5 0 0 1 3 12Z', paint: 'blue' },
    { kind: 'block', box: [3, 4, 11, 3], round: 1.5, paint: 'aqua' },
  ],
  book: [
    {
      kind: 'shape',
      d: 'M2.5 4.5A1.5 1.5 0 0 1 4 3H10V17H4A1.5 1.5 0 0 1 2.5 15.5Z',
      paint: 'violet',
    },
    {
      kind: 'shape',
      d: 'M10 3H16A1.5 1.5 0 0 1 17.5 4.5V15.5A1.5 1.5 0 0 1 16 17H10Z',
      paint: 'pink',
    },
  ],
  star: [{ kind: 'shape', d: star, paint: 'sun', soft: 1.5 }],
  coin: [
    { kind: 'dot', at: [10, 10], r: 7.5, paint: 'green' },
    { kind: 'shape', d: 'M10 2.5A7.5 7.5 0 0 1 10 17.5Z', paint: 'aqua' },
  ],
  flower: [
    { kind: 'dot', at: [10, 5.8], r: 3.8, paint: 'pink' },
    { kind: 'dot', at: [14.2, 10], r: 3.8, paint: 'pink' },
    { kind: 'dot', at: [10, 14.2], r: 3.8, paint: 'pink' },
    { kind: 'dot', at: [5.8, 10], r: 3.8, paint: 'pink' },
    { kind: 'dot', at: [10, 10], r: 2.8, paint: 'sun' },
  ],
  bulb: [
    { kind: 'dot', at: [10, 8], r: 6, paint: 'sun' },
    { kind: 'block', box: [7, 14, 6, 4], round: 1.5, paint: 'orange' },
  ],
  leaf: [
    { kind: 'shape', d: 'M17 3C17 12 12 17 4 16C3 8 8 3 17 3Z', paint: 'green' },
    { kind: 'shape', d: 'M17 3C17 12 12 17 4 16Z', paint: 'aqua' },
  ],
  wave: [
    { kind: 'dot', at: [10, 10], r: 7.5, paint: 'blue' },
    {
      kind: 'shape',
      d: 'M2.7 11.5Q6.3 8 10 11.5T17.3 11.5A7.5 7.5 0 0 1 2.7 11.5Z',
      paint: 'aqua',
    },
  ],
  moon: [
    { kind: 'shape', d: 'M12 2.5A7.5 7.5 0 1 0 17.5 13A6.5 6.5 0 0 1 12 2.5Z', paint: 'blush' },
    { kind: 'dot', at: [15.5, 5.5], r: 1.4, paint: 'sun' },
  ],
  heart: [
    {
      kind: 'shape',
      d: 'M10 17L3.3 10.2A4 4 0 0 1 10 5.6A4 4 0 0 1 16.7 10.2Z',
      paint: 'rose',
      soft: 0.8,
    },
  ],
  mountain: [
    { kind: 'shape', d: 'M2 16.5L8 5L14 16.5Z', paint: 'violet', soft: 0.8 },
    { kind: 'shape', d: 'M9 16.5L13.5 9L18 16.5Z', paint: 'blue', soft: 0.8 },
    { kind: 'dot', at: [15, 4.5], r: 2, paint: 'sun' },
  ],
  bolt: [{ kind: 'shape', d: 'M11.5 2.5L4 11H9L8 17.5L16 8.5H10.8Z', paint: 'sun', soft: 0.8 }],
  key: [
    { kind: 'line', d: 'M10 10H17.5M14.5 10V13.5', paint: 'sand', width: 2.4 },
    {
      kind: 'line',
      d: 'M9.7 10A3.2 3.2 0 1 1 3.3 10A3.2 3.2 0 0 1 9.7 10',
      paint: 'orange',
      width: 2.4,
    },
  ],
  chat: [
    { kind: 'shape', d: 'M3 4H17V13H9L5 17V13H3Z', paint: 'aqua', soft: 1 },
    { kind: 'dot', at: [7.5, 8.5], r: 1.2, paint: 'sea' },
    { kind: 'dot', at: [12.5, 8.5], r: 1.2, paint: 'sea' },
  ],
  box: [
    { kind: 'shape', d: 'M3 7H17V16.5H3Z', paint: 'sand', soft: 0.8 },
    { kind: 'shape', d: 'M3 7L5 3.5H15L17 7Z', paint: 'orange', soft: 0.8 },
    { kind: 'block', box: [8.5, 7, 3, 4], paint: 'rose' },
  ],
  gem: [
    { kind: 'shape', d: 'M5.5 3.5H14.5L18 8L10 17L2 8Z', paint: 'blue', soft: 0.8 },
    { kind: 'shape', d: 'M7 8H13L10 17Z', paint: 'aqua' },
  ],
  ring: [
    { kind: 'line', d: 'M16 10A6 6 0 1 1 10 4', paint: 'violet', width: 3 },
    { kind: 'line', d: 'M10 4A6 6 0 0 1 16 10', paint: 'pink', width: 3 },
  ],
  chart: [
    { kind: 'block', box: [3, 11, 4, 6], round: 1, paint: 'green' },
    { kind: 'block', box: [8, 7, 4, 10], round: 1, paint: 'aqua' },
    { kind: 'block', box: [13, 3, 4, 14], round: 1, paint: 'blue' },
  ],
  cloud: [
    { kind: 'dot', at: [14.8, 11.8], r: 3.5, paint: 'pink' },
    { kind: 'dot', at: [6.5, 11.5], r: 3.8, paint: 'blush' },
    { kind: 'dot', at: [11, 8.5], r: 4.8, paint: 'blush' },
    { kind: 'block', box: [6.5, 11, 8, 4.3], paint: 'blush' },
  ],
  rocket: [
    { kind: 'shape', d: 'M7 10L4 15L7.5 13.5ZM13 10L16 15L12.5 13.5Z', paint: 'rose', soft: 0.8 },
    { kind: 'shape', d: 'M8.5 14H11.5L10 17.5Z', paint: 'orange', soft: 0.8 },
    { kind: 'shape', d: 'M10 2.5C13.5 5 14 9 13 13H7C6 9 6.5 5 10 2.5Z', paint: 'blush' },
    { kind: 'dot', at: [10, 8], r: 1.6, paint: 'blue' },
  ],
}
