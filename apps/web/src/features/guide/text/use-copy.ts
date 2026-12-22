import { useEffect, useState } from 'react'

const shownMilliseconds = 2000

export function useCopy() {
  const [status, setStatus] = useState<'ready' | 'copied' | 'failed'>('ready')

  useEffect(() => {
    if (status === 'ready') return
    const timer = setTimeout(() => setStatus('ready'), shownMilliseconds)
    return () => clearTimeout(timer)
  }, [status])

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text)
      setStatus('copied')
    } catch {
      setStatus('failed')
    }
  }

  return { status, copy }
}
