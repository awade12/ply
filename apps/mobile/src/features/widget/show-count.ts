// Expo Go can't hold widgets, so there this does nothing.
import { describeCount } from '@tracker/client'
import { isRunningInExpoGo } from 'expo'

export async function showCount(count: number) {
  if (isRunningInExpoGo()) return
  const { moveWidget } = await import('./move-widget.tsx')
  moveWidget.updateSnapshot({ count, words: describeCount(count) })
}

export async function hideCount() {
  if (isRunningInExpoGo()) return
  const { moveWidget } = await import('./move-widget.tsx')
  moveWidget.updateSnapshot({ words: 'Sign in to Ply' })
}
