import type { ReactNode } from 'react'
import { Icon } from '../../../shared/ui/icon.tsx'
import { documentIcons } from '../../document/list/document-list.tsx'
import { describeHolder } from '../../issue/data/describe-holder.ts'
import { findTeamOf } from '../../issue/data/issue-context.ts'
import type { Issue } from '../../issue/data/issue-queries.ts'
import { StatusMark } from '../../issue/marks/status-mark.tsx'
import { ProjectMark } from '../../project/project-tag.tsx'
import type { Project } from '../../project/projects-query.ts'
import type { useGoTo } from '../data/use-go-to.ts'
import { MatchedText } from '../list/match-text.tsx'
import type { MenuRow } from '../list/menu-row.tsx'
import type { Menu } from '../menu-context.ts'

type RowTools = { menu: Menu; goTo: ReturnType<typeof useGoTo>; words: string }

export function buildIssueRow(issue: Issue, tools: RowTools, end?: ReactNode): MenuRow {
  const { menu, goTo, words } = tools
  const { workspace, userId } = menu.context
  const { code, stuckAfterDays } = findTeamOf(menu.context, issue)
  const holder = workspace.people.find(({ id }) => id === issue.holderId)
  const { text, tone } = describeHolder(issue, { holder, userId, stuckAfterDays })
  const place = { teamId: issue.teamId, number: String(issue.number) }
  return {
    id: issue.id,
    mark: <StatusMark status={issue.status} />,
    title: <MatchedText text={issue.title} words={words} />,
    note: `${code}-${issue.number}`,
    end: end ?? <span className={tone}>{text}</span>,
    act: () => goTo.openIssue(code, issue.number),
    showActions: () => menu.show({ name: 'actions', place }),
  }
}

export function buildProjectRow(project: Project, { goTo, words }: RowTools): MenuRow {
  return {
    id: project.id,
    mark: <ProjectMark color={project.color} />,
    title: <MatchedText text={project.name} words={words} />,
    end: 'Project',
    act: () => goTo.openProject(project.id),
  }
}

type DocumentLike = {
  id: string
  projectId: string | null
  title: string
  kind: keyof typeof documentIcons
  line?: string | null
}

export function buildDocumentRow(
  document: DocumentLike,
  project: Project | undefined,
  { goTo, words }: RowTools,
): MenuRow {
  const { id, projectId, title, kind, line } = document
  const projectPlace = words ? project?.name : `Doc in ${project?.name}`
  return {
    id,
    mark: <Icon name={documentIcons[kind]} className="text-ink-soft" />,
    title: <MatchedText text={title || 'Untitled'} words={words} />,
    line: line && <MatchedText text={line} words={words} />,
    end: projectId ? projectPlace : 'Note',
    act: () => goTo.openDocument(projectId, id),
  }
}
