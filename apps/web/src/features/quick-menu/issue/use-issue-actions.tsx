import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { Icon, type IconName } from '../../../shared/ui/icon.tsx'
import { cyclesQuery } from '../../cycle/cycles-query.ts'
import { useDeleteIssue } from '../../deleted/use-delete.ts'
import { describeHolder } from '../../issue/data/describe-holder.ts'
import { findTeamOf } from '../../issue/data/issue-context.ts'
import { type Issue, issueQuery } from '../../issue/data/issue-queries.ts'
import { useChangeIssue } from '../../issue/data/use-change-issue.ts'
import { describeDue } from '../../issue/due/describe-due.ts'
import { findLabels } from '../../issue/label/label-mark.tsx'
import { StatusMark, statusLabels } from '../../issue/marks/status-mark.tsx'
import { describeCounts } from '../../issue/sub-issue/sub-issue-counts.tsx'
import { describeBlockers, isWaiting } from '../../issue/wait/use-waits.ts'
import type { MenuRow } from '../list/menu-row.tsx'
import type { IssuePlace, IssueStepName, Menu } from '../menu-context.ts'

const copiedMilliseconds = 700

type Action = MenuRow & { name: string }

export function usePlacedIssue(place?: IssuePlace) {
  const { data } = useQuery({
    ...issueQuery(place?.teamId ?? '', place?.number ?? ''),
    enabled: Boolean(place),
  })
  return data?.issue
}

export function useIssueActions(menu: Menu, issue: Issue | undefined) {
  const [copyResult, setCopyResult] = useState<string>()
  const change = useChangeIssue()
  const remove = useDeleteIssue(menu.context)
  const queryClient = useQueryClient()
  const router = useRouter()
  if (!issue) return { title: undefined, rows: [] }

  const { workspace, userId } = menu.context
  const { code, stuckAfterDays } = findTeamOf(menu.context, issue)
  const team = workspace.teams.find(({ id }) => id === issue.teamId)
  const holder = workspace.people.find(({ id }) => id === issue.holderId)
  const { text, tone } = describeHolder(issue, { holder, userId, stuckAfterDays })
  const place = { teamId: issue.teamId, number: String(issue.number) }
  const labels = findLabels(workspace, issue.labelIds)
  const drawMark = (name: IconName) => <Icon name={name} className="text-ink-muted" />
  const open = (name: IssueStepName) => () => menu.show({ name, place })

  async function startSubIssue(parent: Issue) {
    if (!team) return
    const cycles = await queryClient.ensureQueryData(cyclesQuery(team.id)).catch(() => [])
    const isCycleOpen = cycles.some(({ id, finishedAt }) => id === parent.cycleId && !finishedAt)
    menu.startIssue({
      team,
      parentId: parent.id,
      projectId: parent.projectId,
      cycleId: isCycleOpen ? parent.cycleId : null,
    })
  }

  async function copyLink() {
    const { href } = router.buildLocation({
      to: '/$workspace/$team/$number',
      params: { workspace: workspace.slug, team: code, number: place.number },
    })
    try {
      await navigator.clipboard.writeText(new URL(href, window.location.origin).href)
      setCopyResult('Link copied')
      setTimeout(menu.close, copiedMilliseconds)
    } catch {
      setCopyResult("Your browser didn't allow copying")
    }
  }

  const rows: Action[] = [
    {
      id: 'pass',
      name: 'Pass to',
      mark: drawMark('arrow'),
      title: 'Pass to…',
      end: <span className={tone}>{text}</span>,
      act: open('pass'),
    },
    ...(issue.holderId === userId
      ? []
      : [
          {
            id: 'take',
            name: 'Take it',
            mark: drawMark('back'),
            title: 'Take it',
            act: () => {
              change.mutate({ issueId: issue.id, change: { holderId: userId } })
              menu.close()
            },
          },
        ]),
    {
      id: 'status',
      name: 'Change status',
      mark: <StatusMark status={issue.status} />,
      title: 'Change status',
      end: statusLabels[issue.status],
      act: open('status'),
    },
    {
      id: 'due',
      name: 'Set due date',
      mark: drawMark('calendar'),
      title: 'Set due date',
      end: issue.dueOn ? describeDue(issue.dueOn) : 'No date',
      act: open('due'),
    },
    {
      id: 'labels',
      name: 'Change labels',
      mark: drawMark('label'),
      title: 'Change labels',
      end: labels.map(({ name }) => name).join(', ') || 'No labels',
      act: open('labels'),
    },
    ...(issue.subIssueCounts.issueCount > 0
      ? []
      : [
          {
            id: 'parent',
            name: 'Move under another issue',
            mark: drawMark('under'),
            title: 'Move under another issue',
            end: issue.parentTitle,
            act: open('parent'),
          },
        ]),
    ...(issue.parentId
      ? []
      : [
          {
            id: 'sub-issue',
            name: 'Add sub-issue',
            mark: drawMark('plus'),
            title: 'Add sub-issue',
            end: issue.subIssueCounts.issueCount > 0 && describeCounts(issue.subIssueCounts),
            act: () => startSubIssue(issue),
          },
        ]),
    {
      id: 'wait',
      name: 'Wait on another issue',
      mark: drawMark('wait'),
      title: 'Wait on another issue',
      end: isWaiting(issue) && describeBlockers(issue),
      act: open('wait'),
    },
    {
      id: 'copy',
      name: 'Copy link',
      mark: drawMark(copyResult === 'Link copied' ? 'check' : 'link'),
      title: copyResult ?? 'Copy link',
      act: copyLink,
    },
    {
      id: 'delete',
      name: 'Delete issue',
      mark: drawMark('trash'),
      title: 'Delete issue',
      end: remove.error?.message,
      act: () => !remove.isPending && remove.mutate(issue, { onSuccess: menu.close }),
    },
  ]
  return { title: `${code}-${issue.number}, ${issue.title}`, rows }
}
