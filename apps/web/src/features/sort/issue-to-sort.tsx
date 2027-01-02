import { Link } from '@tanstack/react-router'
import {
  describeSuggestion,
  formatDay,
  type IssueContext,
  listChoices,
  type SortAnswer,
  statusLabels,
  type Team,
  type UnsortedIssue,
} from '@tracker/client'
import type { SortChoice } from '@tracker/contract'
import { useEffect, useRef, useState } from 'react'
import { MarkdownText } from '../../shared/writing/markdown/markdown-text.tsx'
import { AnswerChoices } from './answer/answer-choices.tsx'
import { GiveChoices } from './answer/give-choices.tsx'
import { SuggestedAnswer } from './answer/suggested-answer.tsx'
import { useSortKeys } from './data/use-sort-keys.ts'

type IssueToSortProps = {
  issue: UnsortedIssue
  team: Team
  context: IssueContext
  hasCycle: boolean
  onAnswer: (choice: SortChoice) => void
}

export function IssueToSort({ issue, team, context, hasCycle, onAnswer }: IssueToSortProps) {
  const { workspace, userId } = context
  const [isGiving, setIsGiving] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const suggested = describeSuggestion(issue, { people: workspace.people, userId, hasCycle })
  const gift = suggested?.choice.answer === 'give' ? suggested.choice : undefined
  const choices = listChoices(hasCycle, issue.status === 'backlog')

  useEffect(() => heading.current?.focus({ preventScroll: true }), [])

  function choose(answer: SortAnswer) {
    if (answer === 'give') setIsGiving(true)
    else onAnswer({ answer })
  }

  useSortKeys((key) => {
    if (isGiving) return false
    const choice = choices[Number(key) - 1]
    if (choice) choose(choice.answer)
    else if (key === 'enter' && suggested) onAnswer(suggested.choice)
    else return false
    return true
  })

  return (
    <>
      <div className="scroll-fade min-h-22 overflow-y-auto pb-6 @max-3xl:flex-1">
        <p className="flex gap-2.5 font-normal text-ink-muted">
          <Link
            to="/$workspace/$team/$number"
            params={{ workspace: workspace.slug, team: team.code, number: String(issue.number) }}
            className="transition-colors hover:text-ink"
          >
            {team.code}-{issue.number}
          </Link>
          {statusLabels[issue.status]}, added {formatDay(new Date(issue.createdAt))}
        </p>
        <h1
          ref={heading}
          tabIndex={-1}
          className="mt-2 text-2xl leading-8 font-semibold tracking-[-0.02em] wrap-anywhere outline-none @3xl:text-title"
        >
          {issue.title}
        </h1>
        {issue.parentTitle && (
          <p className="mt-1.5 font-normal text-ink-muted">Part of {issue.parentTitle}</p>
        )}
        {issue.description && <MarkdownText text={issue.description} className="mt-4" />}
      </div>
      <div className="shrink-0 pt-4">
        {isGiving ? (
          <GiveChoices
            context={context}
            teamId={team.id}
            suggested={gift}
            hasCycle={hasCycle}
            onGive={(chosen) => onAnswer({ answer: 'give', ...chosen })}
            onBack={() => setIsGiving(false)}
          />
        ) : (
          <>
            {suggested && (
              <SuggestedAnswer
                title={suggested.title}
                text={suggested.text}
                onAgree={() => onAnswer(suggested.choice)}
              />
            )}
            <AnswerChoices choices={choices} onChoose={choose} />
          </>
        )}
      </div>
    </>
  )
}
