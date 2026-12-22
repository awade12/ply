import { useState } from 'react'
import { useProjects } from '../../project/project-tag.tsx'
import { useCurrentPlace } from '../data/recent-places.ts'
import { useSearch } from '../data/search-query.ts'
import { useGoTo } from '../data/use-go-to.ts'
import { useIssueActions, usePlacedIssue } from '../issue/use-issue-actions.tsx'
import { hasEveryWord } from '../list/match-text.tsx'
import { MenuList } from '../list/menu-list.tsx'
import type { Menu } from '../menu-context.ts'
import { buildDocumentRow, buildIssueRow, buildProjectRow } from './build-rows.tsx'
import { useCommandRows } from './use-command-rows.tsx'
import { useStartRows } from './use-start-rows.tsx'

export function HomeStep({ menu }: { menu: Menu }) {
  const { workspace } = menu.context
  const [text, setText] = useState('')
  const words = text.trim()
  const place = useCurrentPlace(menu.context)
  const issue = usePlacedIssue(place?.kind === 'issue' ? place : undefined)
  const actions = useIssueActions(menu, issue)
  const { moveRows, recentRows, moveCount } = useStartRows(menu)
  const commands = useCommandRows(menu, moveCount)
  const projects = useProjects(workspace)
  const { found, error, isBusy } = useSearch(workspace.id, words)
  const tools = { menu, goTo: useGoTo(menu), words }

  const actionGroup = { title: actions.title, rows: actions.rows }
  const startGroups = issue
    ? [
        actionGroup,
        { title: 'Go to', rows: commands.goToRows },
        { title: 'Create', rows: commands.readCreate() },
      ]
    : [
        { title: 'Your move', rows: moveRows },
        { title: 'Recent', rows: recentRows },
        { title: 'Create', rows: commands.readCreate() },
      ]

  const createMatches = commands.matchCommands(commands.readCreate(), words)
  const commandGroups = [
    { title: actions.title, rows: commands.matchCommands(actions.rows, words) },
    { title: 'Go to', rows: commands.matchCommands(commands.goToRows, words) },
    { title: 'Create', rows: createMatches },
  ]
  const resultGroups = [
    { title: 'Issues', rows: (found?.issues ?? []).map((item) => buildIssueRow(item, tools)) },
    {
      title: 'Docs',
      rows: (found?.documents ?? []).map((item) =>
        buildDocumentRow(
          item,
          projects.find(({ id }) => id === item.projectId),
          tools,
        ),
      ),
    },
    {
      title: 'Projects',
      rows: projects
        .filter(({ name }) => hasEveryWord(name, words))
        .map((project) => buildProjectRow(project, tools)),
    },
  ]
  const isEmpty = [...commandGroups, ...resultGroups].every(({ rows }) => rows.length === 0)
  const canCreate = createMatches.length === 0 && (found !== undefined || error !== null)
  const createRows = canCreate ? commands.readCreate(words) : []
  const createGroup = {
    title: isEmpty ? undefined : 'Create',
    rows: isEmpty ? createRows : createRows.slice(0, 1),
  }

  function describeProblem() {
    if (commands.error) return commands.error.message
    if (!words) return
    if (error) return "Search isn't working right now. Try again in a moment."
    if (isEmpty && canCreate && !isBusy) return 'Nothing has that name yet. Make it?'
  }

  const startHints = ['Enter to choose', 'Esc to close']
  const resultHints = ['Enter to open', 'Tab for actions', 'Esc to close']
  return (
    <MenuList
      menu={menu}
      label="Search and quick menu"
      placeholder="Search, or type what you want to do"
      words={text}
      onWords={setText}
      groups={words ? [...commandGroups, ...resultGroups, createGroup] : startGroups}
      message={describeProblem()}
      isBusy={isBusy}
      hints={(words && isEmpty) || (!words && issue) ? startHints : resultHints}
    />
  )
}
