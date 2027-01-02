import { useQuery } from '@tanstack/react-query'
import { useEffect } from 'react'
import { movesQuery } from '../../shared/data/queries.ts'
import { useWork } from '../../shared/data/work.tsx'
import { startRefresh, stopRefresh } from './refresh-count.ts'
import { hideCount, showCount } from './show-count.ts'

export function WidgetCount() {
  const { api, workspace, userId } = useWork()
  const { data: count } = useQuery({
    ...movesQuery(api, workspace.id),
    select: ({ yours }) => yours.length,
  })

  useEffect(() => {
    if (count !== undefined) void showCount(count)
  }, [count])

  useEffect(() => {
    void startRefresh({ organizationId: workspace.id, userId })
  }, [workspace.id, userId])

  useEffect(
    () => () => {
      void hideCount()
      void stopRefresh()
    },
    [],
  )
  return null
}
