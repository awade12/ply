// EventSource reconnects by itself, so every new connection reloads whatever it may have missed.
import { useQueryClient } from '@tanstack/react-query'
import { liveEvent } from '@tracker/contract'
import { useEffect } from 'react'
import { reloadAfterDeleting } from '../deleted/deleted-queries.ts'

export function useLiveUpdates(organizationId: string) {
  const queryClient = useQueryClient()

  useEffect(() => {
    const reload = (...keys: string[][]) => {
      for (const queryKey of keys) queryClient.invalidateQueries({ queryKey })
    }
    const source = new EventSource(`/api/live/${organizationId}`)
    source.onopen = () =>
      reload(
        ['workspaces'],
        ['agents'],
        ['members'],
        ['invites'],
        ['issues'],
        ['issue'],
        ['moves'],
        ['unsorted'],
        ['unsorted-counts'],
        ['recap'],
        ['cycles'],
        ['projects'],
        ['documents'],
        ['document'],
        ['templates'],
        ['latest-version'],
      )
    source.onmessage = ({ data }) => {
      const { kind } = liveEvent.parse(JSON.parse(data))
      if (/^(issue|project)-(deleted|restored)$/.test(kind)) void reloadAfterDeleting(queryClient)
      else if (kind === 'agent-seen') reload(['agents'])
      else if (kind.startsWith('agent-')) reload(['workspaces'], ['agents'])
      else if (kind.startsWith('member-')) reload(['workspaces'], ['members'], ['invites'])
      else if (kind === 'invite-changed') reload(['invites'])
      else if (kind.startsWith('team-') || kind === 'workspace-edited') reload(['workspaces'])
      else if (kind.startsWith('label-')) reload(['workspaces'], ['issues'], ['issue'], ['moves'])
      else if (kind.startsWith('template-')) reload(['templates'])
      else if (kind === 'issue-suggested') reload(['unsorted'])
      else if (kind === 'recap-written') reload(['recap'])
      else if (kind.startsWith('document-')) reload(['documents'], ['document'])
      else if (kind.startsWith('project-')) reload(['projects'])
      else {
        reload(['issues'], ['issue'], ['moves'], ['cycles'], ['projects'])
        reload(['unsorted'], ['unsorted-counts'], ['recap'])
      }
    }
    return () => source.close()
  }, [organizationId, queryClient])
}
