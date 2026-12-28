import { Link } from '@tanstack/react-router'
import { Fragment } from 'react'
import { findTeamOf, type IssueContext } from '../data/issue-context.ts'
import type { Issue } from '../data/issue-queries.ts'
import { findBlockers, isWaiting } from './use-waits.ts'

type LinkedIssue = Issue['waitsOn'][number] | Issue

function IssueLinks({ issues, context }: { issues: LinkedIssue[]; context: IssueContext }) {
  return issues.map((issue, index) => (
    <Fragment key={issue.id}>
      {index > 0 && (index === issues.length - 1 ? ' and ' : ', ')}
      {'isHidden' in issue && issue.isHidden ? (
        issue.title
      ) : (
        <Link
          to="/$workspace/$team/$number"
          params={{
            workspace: context.workspace.slug,
            team: findTeamOf(context, issue).code,
            number: String(issue.number),
          }}
          className="font-medium text-ink underline decoration-ink-muted underline-offset-3 transition-colors hover:decoration-ink"
        >
          {issue.title}
        </Link>
      )}
    </Fragment>
  ))
}

type WaitLinesProps = { issue: Issue; waiters: Issue[]; context: IssueContext }

export function WaitLines({ issue, waiters, context }: WaitLinesProps) {
  const isHoldingUp = issue.status !== 'done' && waiters.length > 0
  return (
    <>
      {isWaiting(issue) && (
        <p className="mt-3 font-normal wrap-anywhere text-ink-soft">
          Can start after <IssueLinks issues={findBlockers(issue)} context={context} />
        </p>
      )}
      {isHoldingUp && (
        <p className="mt-3 font-normal wrap-anywhere text-ink-soft">
          <IssueLinks issues={waiters} context={context} /> {waiters.length === 1 ? 'is' : 'are'}{' '}
          waiting on this
        </p>
      )}
    </>
  )
}
