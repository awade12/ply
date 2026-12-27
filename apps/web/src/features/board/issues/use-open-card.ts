import { viewportCoordsToSceneCoords } from '@excalidraw/excalidraw'
import type { ExcalidrawImperativeAPI } from '@excalidraw/excalidraw/types'
import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import type { IssueContext } from '../../issue/data/issue-context.ts'
import { issuesQuery } from '../../issue/data/issue-queries.ts'
import { type Card, listCards } from './cards.ts'

type Spot = { clientX: number; clientY: number }

export function useOpenCard(api: ExcalidrawImperativeAPI | null, { workspace }: IssueContext) {
  const client = useQueryClient()
  const navigate = useNavigate()

  function open(card: Card | undefined) {
    if (!card) return false
    for (const { id, code } of workspace.teams) {
      const issues = client.getQueryData(issuesQuery(id).queryKey)
      const issue = issues?.find((one) => one.id === card.issueId)
      if (!issue) continue
      const params = { workspace: workspace.slug, team: code, number: String(issue.number) }
      void navigate({ to: '/$workspace/$team/$number', params })
    }
    return true
  }

  return {
    openPicked() {
      if (!api) return false
      const { selectedElementIds } = api.getAppState()
      const picked = listCards(api.getSceneElements()).filter(({ id }) => selectedElementIds[id])
      return picked.length === 1 && open(picked[0])
    },
    openAt(spot: Spot) {
      if (!api) return false
      const { x, y } = viewportCoordsToSceneCoords(spot, api.getAppState())
      const isUnder = (card: Card) =>
        x >= card.x && x <= card.x + card.width && y >= card.y && y <= card.y + card.height
      return open(listCards(api.getSceneElements()).findLast(isUnder))
    },
  }
}
