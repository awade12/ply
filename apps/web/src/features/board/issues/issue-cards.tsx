// Shows what an issue is doing right now on top of its shape. The shape underneath still does the
// moving, picking and connecting, so only the name of the issue can be clicked here.
import type { ExcalidrawElement } from '@excalidraw/excalidraw/element/types'
import type { AppState, ExcalidrawImperativeAPI } from '@excalidraw/excalidraw/types'
import { Link } from '@tanstack/react-router'
import { motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { quick } from '../../../shared/motion/transitions.ts'
import { Avatar } from '../../../shared/ui/avatar.tsx'
import { useLinkableIssues } from '../../document/editor/blocks/use-linkable-issues.ts'
import { describeHolder, describeMissing } from '../../issue/data/describe-holder.ts'
import { findTeamOf, type IssueContext } from '../../issue/data/issue-context.ts'
import type { Issue } from '../../issue/data/issue-queries.ts'
import { StatusMark } from '../../issue/marks/status-mark.tsx'
import { type Card, cardRadius, listCards } from './cards.ts'

type IssueCardsProps = { api: ExcalidrawImperativeAPI | null; context: IssueContext }

export function IssueCards({ api, context }: IssueCardsProps) {
  const layer = useRef<HTMLDivElement>(null)
  const [cards, setCards] = useState<Card[]>([])

  useEffect(() => {
    if (!api) return
    const follow = (elements: readonly ExcalidrawElement[], state: AppState) => {
      const { scrollX, scrollY, zoom } = state
      if (layer.current) {
        layer.current.style.transform = `scale(${zoom.value}) translate(${scrollX}px, ${scrollY}px)`
      }
      const next = listCards(elements)
      setCards((current) => (JSON.stringify(current) === JSON.stringify(next) ? current : next))
    }
    follow(api.getSceneElements(), api.getAppState())
    return api.onChange(follow)
  }, [api])

  return (
    <div className="pointer-events-none absolute inset-0 z-5 overflow-hidden">
      <div ref={layer} className="absolute top-0 left-0 origin-top-left">
        {cards.length > 0 && <CardList cards={cards} context={context} />}
      </div>
    </div>
  )
}

function CardList({ cards, context }: { cards: Card[]; context: IssueContext }) {
  const issues = useLinkableIssues(null, context)
  return cards.map((card) => {
    const issue = issues?.find(({ id }) => id === card.issueId)
    const { x: left, y: top, width, height, angle: rotate } = card
    return (
      <motion.div
        key={card.id}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={quick}
        style={{ rotate: `${rotate}rad`, borderRadius: cardRadius, left, top, width, height }}
        className="absolute flex flex-col gap-2 overflow-hidden bg-selected p-3 font-normal text-ui"
      >
        {issue ? (
          <CardFacts issue={issue} context={context} />
        ) : (
          <>
            <p className="min-h-0 flex-1 overflow-hidden text-ink-soft">{card.title}</p>
            {issues && <p className="text-ink-muted text-xs">{describeMissing(context)}</p>}
          </>
        )}
      </motion.div>
    )
  })
}

function CardFacts({ issue, context }: { issue: Issue; context: IssueContext }) {
  const { workspace, userId } = context
  const { code, stuckAfterDays } = findTeamOf(context, issue)
  const holder = workspace.people.find(({ id }) => id === issue.holderId)
  const { text, tone } = describeHolder(issue, { holder, userId, stuckAfterDays })
  const number = String(issue.number)
  return (
    <>
      <Link
        to="/$workspace/$team/$number"
        params={{ workspace: workspace.slug, team: code, number }}
        className="pointer-events-auto flex shrink-0 items-center gap-1.5 self-start text-ink-muted text-xs transition-colors hover:text-ink"
      >
        <StatusMark status={issue.status} />
        {code}-{number}
      </Link>
      <p className="wrap-break-word min-h-0 flex-1 overflow-hidden font-medium text-ink">
        {issue.title}
      </p>
      <p className={`flex shrink-0 items-center justify-between gap-2 text-xs ${tone}`}>
        <span className="truncate">{text}</span>
        {holder && <Avatar person={holder} />}
      </p>
    </>
  )
}
