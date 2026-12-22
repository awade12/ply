// Cells may hold commas, line breaks and doubled quotes when they are wrapped in quotes.
const cell = /(?:"((?:[^"]|"")*)"|([^",\r\n]*))(,|\r\n|\n|\r|$)/y

export function readCsv(text: string) {
  const source = text.replace(/^\uFEFF/, '')
  const rows: string[][] = []
  let row: string[] = []
  cell.lastIndex = 0
  while (cell.lastIndex < source.length) {
    const found = cell.exec(source)
    if (!found) throw new Error('This file is damaged. Export it from Linear again.')
    const [, quoted, plain = '', end] = found
    row.push(quoted?.replaceAll('""', '"') ?? plain)
    if (end === ',') {
      if (cell.lastIndex === source.length) row.push('')
      else continue
    }
    rows.push(row)
    row = []
  }
  return rows.filter((cells) => cells.some(Boolean))
}
