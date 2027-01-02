// A field shows a changed row a moment late. Keys pressed in that moment still tell us the old text, and taking it as it
// is would bring back a sign that just became a list, or erase words that were just joined. The smaller change tells
// which text someone typed in, and only that change is carried over.

export function findEdit(from: string, to: string) {
  const most = Math.min(from.length, to.length)
  let start = 0
  while (start < most && from[start] === to[start]) start += 1
  let end = 0
  while (end < most - start && from.at(-1 - end) === to.at(-1 - end)) end += 1
  const removed = from.length - start - end
  const added = to.slice(start, to.length - end)
  return { start, removed, added, size: removed + added.length }
}

const findShift = (field: string, row: string) =>
  row.endsWith(field) || (field.endsWith(row) && !field.startsWith(row))
    ? row.length - field.length
    : 0

export function followTyping(field: string, row: string, typed: string) {
  if (field === row) return typed
  const edit = findEdit(field, typed)
  if (findEdit(row, typed).size <= edit.size) return typed
  const shift = findShift(field, row)
  const keep = (place: number) => Math.min(Math.max(place + shift, 0), row.length)
  return row.slice(0, keep(edit.start)) + edit.added + row.slice(keep(edit.start + edit.removed))
}
