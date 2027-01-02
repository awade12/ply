import { styled } from 'nativewind'
import { useState } from 'react'
import { RefreshControl, type RefreshControlProps } from 'react-native'

const Spinner = styled(RefreshControl, {
  className: { target: 'style', nativeStyleMapping: { color: 'tintColor' } },
})

type PullToReloadProps = Omit<RefreshControlProps, 'refreshing' | 'onRefresh'> & {
  onReload: () => Promise<unknown>
}

export function PullToReload({ onReload, ...props }: PullToReloadProps) {
  const [isReloading, setIsReloading] = useState(false)

  async function reload() {
    setIsReloading(true)
    await onReload()
    setIsReloading(false)
  }

  return (
    <Spinner {...props} className="text-ink-muted" refreshing={isReloading} onRefresh={reload} />
  )
}
