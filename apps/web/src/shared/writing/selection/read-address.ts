const hasScheme = /^(https?:\/\/|mailto:)/i
const isEmail = /^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/

export function readAddress(text: string) {
  const typed = text.trim()
  if (!typed || /\s/.test(typed)) return undefined
  const full = hasScheme.test(typed)
    ? typed
    : isEmail.test(typed)
      ? `mailto:${typed}`
      : `https://${typed}`
  return URL.canParse(full) ? full : undefined
}

export const shortenAddress = (address: string) =>
  address
    .replace(hasScheme, '')
    .replace(/^www\./, '')
    .replace(/\/$/, '')
