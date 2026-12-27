// Skips a turn while the last one is still working, and lets it finish before the server stops.
const checkMilliseconds = 60_000

export function runEveryMinute(work: () => Promise<unknown>) {
  let working: Promise<void> | null = null

  function check() {
    working ??= work()
      .then(() => {})
      .catch(console.error)
      .finally(() => {
        working = null
      })
  }

  check()
  const timer = setInterval(check, checkMilliseconds)
  return async () => {
    clearInterval(timer)
    await working
  }
}
