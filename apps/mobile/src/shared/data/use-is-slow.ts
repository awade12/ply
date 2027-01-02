// An iPhone waits a full minute for a server that doesn't answer, so people hear about it sooner.
import { useEffect, useState } from 'react'

const patience = 6000

export function useIsSlow(isWaiting: boolean) {
  const [isSlow, setIsSlow] = useState(false)
  useEffect(() => {
    if (!isWaiting) return setIsSlow(false)
    const timer = setTimeout(() => setIsSlow(true), patience)
    return () => clearTimeout(timer)
  }, [isWaiting])
  return isSlow
}
