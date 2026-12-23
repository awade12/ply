const units = ['bytes', 'KB', 'MB', 'GB']

export function formatSize(bytes: number) {
  const step = Math.min(units.length - 1, Math.floor(Math.log(Math.max(1, bytes)) / Math.log(1024)))
  const value = bytes / 1024 ** step
  const digits = step > 1 && value < 10 ? 1 : 0
  return `${value.toLocaleString(undefined, { maximumFractionDigits: digits })} ${units[step]}`
}
