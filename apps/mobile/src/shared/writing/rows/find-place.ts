export type Line = { text: string; x: number; y: number; width: number; height: number }

export function findPlace(lines: readonly Line[], x: number, y: number) {
  let start = 0
  for (const [index, line] of lines.entries()) {
    const isLast = index === lines.length - 1
    if (y <= line.y + line.height || isLast) {
      const share = line.width > 0 ? (x - line.x) / line.width : 1
      const most = isLast ? line.text.length : Math.max(line.text.length - 1, 0)
      return start + Math.min(Math.max(Math.round(share * line.text.length), 0), most)
    }
    start += line.text.length
  }
  return start
}
