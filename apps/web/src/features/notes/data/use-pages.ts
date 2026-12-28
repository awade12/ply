// Moves show at once and are saved behind it. If a save fails, the list loads again.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMatch, useNavigate } from '@tanstack/react-router'
import type { ArrangeDocumentInput } from '@tracker/contract'
import { useOfferUndo } from '../../deleted/undo-provider.tsx'
import {
  arrangeDocument,
  createDocument,
  deleteDocument,
  documentsQuery,
  restoreDocument,
} from '../../document/documents-query.ts'
import type { Workspace } from '../../team/workspace-queries.ts'
import { listInside, type Page, type PagePlace, putInPlace } from './page-tree.ts'

type NewPage = { parentId: string | null; isBoard: boolean }

const none: Page[] = []

export const useOpenNote = () =>
  useMatch({ from: '/_signed-in/$workspace/notes/', shouldThrow: false })?.search.doc

export function usePages(workspace: Workspace) {
  const place = { organizationId: workspace.id, projectId: null }
  const query = documentsQuery(place)
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const offerUndo = useOfferUndo()
  const openId = useOpenNote()
  const { data: pages = none } = useQuery({ ...query, enabled: !workspace.isLimited })

  const change = useMutation({
    scope: { id: 'pages' },
    mutationFn: ({ id, input }: { id: string; input: ArrangeDocumentInput }) =>
      arrangeDocument(id, input),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['documents'] }),
  })

  const create = useMutation({
    mutationFn: (input: NewPage) => createDocument(place, input),
    onSuccess: ({ id }) => open(id),
  })

  const remove = useMutation({
    mutationFn: ({ id }: Page) => deleteDocument(id),
    onSuccess: async (_deleted, page) => {
      const gone = [page.id, ...listInside(pages, page.id)]
      offerUndo({
        id: page.id,
        text: `${page.title || 'Untitled'} deleted`,
        restore: () => restoreDocument(page.id),
        open: () => open(page.id),
      })
      if (!openId || gone.includes(openId)) await open()
      else await queryClient.invalidateQueries({ queryKey: ['documents'] })
      for (const id of gone) queryClient.removeQueries({ queryKey: ['document', id] })
    },
  })

  async function open(doc?: string) {
    await queryClient.invalidateQueries({ queryKey: ['documents'] })
    await navigate({
      to: '/$workspace/notes',
      params: { workspace: workspace.slug },
      search: { doc },
    })
  }

  function show(update: (current: Page[]) => Page[]) {
    void queryClient.cancelQueries({ queryKey: query.queryKey, exact: true })
    queryClient.setQueryData(query.queryKey, (current) => current && update(current))
  }

  return {
    pages,
    error: change.error ?? create.error ?? remove.error,
    isCreating: create.isPending,
    create: (parentId: string | null, isBoard = false) => create.mutate({ parentId, isBoard }),
    remove: (page: Page) => remove.mutate(page),
    place(id: string, chosen: PagePlace) {
      show((current) => putInPlace(current, id, chosen))
      change.mutate({ id, input: chosen })
    },
    change(
      id: string,
      input: Pick<ArrangeDocumentInput, 'icon' | 'hasCover' | 'coverImageId' | 'kind'>,
    ) {
      show((current) => current.map((page) => (page.id === id ? { ...page, ...input } : page)))
      change.mutate({ id, input })
    },
  }
}

export type Pages = ReturnType<typeof usePages>
