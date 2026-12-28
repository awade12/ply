import { Link } from '@tanstack/react-router'
import type { SortChoice } from '@tracker/contract'
import { useEffect, useRef, useState } from 'react'
import { formatDay } from '../../shared/date/days.ts'
import { MarkdownText } from '../../shared/writing/markdown/markdown-text.tsx'
import type { IssueContext } from '../issue/data/issue-context.ts'
import { statusLabels } from '../issue/marks/status-mark.tsx'
import type { Team } from '../team/workspace-queries.ts'
import { AnswerChoices, listChoices } from './answer/answer-choices.tsx'
import { GiveChoices } from './answer/give-choices.tsx'
import { SuggestedAnswer } from './answer/suggested-answer.tsx'
import { describeChoice } from './data/describe-choice.ts'
import type { UnsortedIssue } from './data/sort-queries.ts'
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
  const { suggestion } = issue
  const suggested =
    suggestion && describeChoice(suggestion.choice, { people: workspace.people, userId, hasCycle })
  const gift = suggestion?.choice.answer === 'give' ? suggestion.choice : undefined
  const choices = listChoices(hasCycle, issue.status === 'backlog')

  useEffect(() => heading.current?.focus({ preventScroll: true }), [])

  function choose(answer: SortChoice['answer']) {
    if (answer === 'give') setIsGiving(true)
    else onAnswer({ answer })
  }

  useSortKeys((key) => {
    if (isGiving) return false
    const choice = choices[Number(key) - 1]
    if (choice) choose(choice.answer)
    else if (key === 'enter' && suggestion && suggested) onAnswer(suggestion.choice)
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
            {suggestion && suggested && (
              <SuggestedAnswer
                title={suggested}
                suggestion={suggestion}
                people={workspace.people}
                onAgree={() => onAnswer(suggestion.choice)}
              />
            )}
            <AnswerChoices choices={choices} onChoose={choose} />
          </>
        )}
      </div>
    </>
  )
}
