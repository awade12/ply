// The sidebar changes at once and is saved behind it. Saves wait for each other, so the last one wins.

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { readJson, type Workspace } from '@tracker/client'
import type { SidebarLayout } from '@tracker/contract'
import { api } from '../../../../shared/api/client.ts'
import { workspacesQuery } from '../../../team/workspace-queries.ts'

const toggle = (ids: string[], id: string) =>
  ids.includes(id) ? ids.filter((each) => each !== id) : [...ids, id]

export function useLayout({ id: organizationId, sidebar }: Workspace) {
  const queryClient = useQueryClient()
  const save = useMutation({
    scope: { id: 'sidebar' },
    mutationFn: (json: SidebarLayout) =>
      readJson(api.workspaces[':organizationId'].sidebar.$put({ param: { organizationId }, json })),
    onError: () => queryClient.invalidateQueries({ queryKey: workspacesQuery.queryKey }),
  })

  function change(update: (layout: SidebarLayout) => Partial<SidebarLayout>) {
    void queryClient.cancelQueries({ queryKey: workspacesQuery.queryKey })
    const saved = queryClient.getQueryData(workspacesQuery.queryKey)
    const latest = saved?.find(({ id }) => id === organizationId)?.sidebar ?? sidebar
    const layout = { ...latest, ...update(latest) }
    queryClient.setQueryData(workspacesQuery.queryKey, (workspaces) =>
      workspaces?.map((each) => (each.id === organizationId ? { ...each, sidebar: layout } : each)),
    )
    save.mutate(layout)
  }

  return {
    favorites: sidebar.favorites,
    toggleFavorite: (id: string) =>
      change(({ favorites }) => ({ favorites: toggle(favorites, id) })),
    isHidden: (id: string) => sidebar.hidden.includes(id),
    toggleHidden: (id: string) => change(({ hidden }) => ({ hidden: toggle(hidden, id) })),
    place: (ids: string[]) =>
      change(({ order }) => ({ order: [...order.filter((id) => !ids.includes(id)), ...ids] })),
    arrange: <Item extends { id: string }>(items: Item[]) => {
      const isPlaced = ({ id }: Item) => sidebar.order.includes(id)
      const placed = items
        .filter(isPlaced)
        .sort((one, other) => sidebar.order.indexOf(one.id) - sidebar.order.indexOf(other.id))
      return [...items.filter((item) => !isPlaced(item)), ...placed]
    },
  }
}

export type Layout = ReturnType<typeof useLayout>
