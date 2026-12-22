// Apps choose their own name, so it is only ever shown as short plain text.
const maxLength = 40

export function nameApp(name: string | null) {
  const plain = (name ?? '')
    .replace(/\s*\(.*\)\s*$/, '')
    .replace(/\s+/g, ' ')
    .trim()
  return plain.slice(0, maxLength) || 'An app'
}
