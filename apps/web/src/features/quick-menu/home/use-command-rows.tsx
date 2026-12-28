import { Icon } from '../../../shared/ui/icon.tsx'
import { useCurrentPlace } from '../data/recent-places.ts'
import { useCreateDocument } from '../data/use-create-document.ts'
import { useGoTo } from '../data/use-go-to.ts'
import { startsEveryWord } from '../list/match-text.tsx'
import type { MenuRow } from '../list/menu-row.tsx'
import type { Menu } from '../menu-context.ts'

const shortestCommand = 3

type Command = MenuRow & { name: string }

export function useCommandRows(menu: Menu, moveCount: number) {
  const { workspace } = menu.context
  const goTo = useGoTo(menu)
  const place = useCurrentPlace(menu.context)
  const createDocument = useCreateDocument(menu)
  const projectId = place && 'projectId' in place ? (place.projectId ?? undefined) : undefined
  const teamId = place?.kind === 'issue' ? place.teamId : undefined
  const team = workspace.teams.find(({ id }) => id === teamId) ?? workspace.teams[0]
  const plus = <Icon name="plus" className="text-ink-muted" />

  function readCreate(title = ''): Command[] {
    const describe = (name: string) => (title ? `${name} “${title}”` : name)
    return [
      ...(team
        ? [
            {
              id: 'new-issue',
              name: 'New issue',
              mark: plus,
              title: describe('New issue'),
              end: title ? `in ${team.name}` : 'C',
              act: () => menu.startIssue({ team, title, projectId }),
            },
          ]
        : []),
      ...(workspace.isLimited
        ? []
        : [
            {
              id: 'new-note',
              name: 'New note',
              mark: plus,
              title: describe('New note'),
              act: () => createDocument.mutate({ projectId: null, title }),
            },
          ]),
      {
        id: 'new-doc',
        name: 'New doc',
        mark: plus,
        title: describe('New doc'),
        end: title && !projectId ? 'in a project' : undefined,
        act: () => {
          if (projectId) createDocument.mutate({ projectId, title })
          else menu.show({ name: 'doc', title })
        },
      },
      {
        id: 'new-project',
        name: 'New project',
        mark: plus,
        title: describe('New project'),
        act: () => menu.startProject(title),
      },
    ]
  }

  const goToRows: Command[] = [
    {
      id: 'go-moves',
      name: 'Your move',
      mark: <Icon name="arrow" className="text-ink-muted" />,
      title: 'Your move',
      end: moveCount > 0 ? `${moveCount} waiting` : undefined,
      act: goTo.openMoves,
    },
    {
      id: 'go-projects',
      name: 'Projects',
      mark: <Icon name="project" className="text-ink-muted" />,
      title: 'Projects',
      act: goTo.openProjects,
    },
    ...(workspace.isLimited
      ? []
      : [
          {
            id: 'go-notes',
            name: 'Notes',
            mark: <Icon name="document" className="text-ink-muted" />,
            title: 'Notes',
            act: goTo.openNotes,
          },
        ]),
    ...workspace.teams.flatMap(({ id, code, name, hasCycles, hasSort, hasRecap, hasRoadmap }) => [
      {
        id: `go-issues-${id}`,
        name: `Issues ${name}`,
        mark: <Icon name="issues" className="text-ink-muted" />,
        title: 'Issues',
        end: name,
        act: () => goTo.openTeam(code, 'issues'),
      },
      ...(hasCycles
        ? [
            {
              id: `go-cycle-${id}`,
              name: `Cycle ${name}`,
              mark: <Icon name="cycle" className="text-ink-muted" />,
              title: 'Cycle',
              end: name,
              act: () => goTo.openTeam(code, 'cycle'),
            },
          ]
        : []),
      ...(hasSort
        ? [
            {
              id: `go-sort-${id}`,
              name: `Sort ${name}`,
              mark: <Icon name="sort" className="text-ink-muted" />,
              title: 'Sort',
              end: name,
              act: () => goTo.openTeam(code, 'sort'),
            },
          ]
        : []),
      ...(hasRecap
        ? [
            {
              id: `go-recap-${id}`,
              name: `Recap ${name}`,
              mark: <Icon name="recap" className="text-ink-muted" />,
              title: 'Recap',
              end: name,
              act: () => goTo.openTeam(code, 'recap'),
            },
          ]
        : []),
      ...(hasRoadmap
        ? [
            {
              id: `go-roadmap-${id}`,
              name: `Roadmap ${name}`,
              mark: <Icon name="roadmap" className="text-ink-muted" />,
              title: 'Roadmap',
              end: name,
              act: () => goTo.openTeam(code, 'roadmap'),
            },
          ]
        : []),
      ...workspace.views
        .filter(({ teamId }) => teamId === id)
        .map((view) => ({
          id: `go-view-${view.id}`,
          name: `${view.name} view`,
          mark: <Icon name="filter" className="text-ink-muted" />,
          title: view.name,
          end: 'View',
          act: () => goTo.openView(code, view),
        })),
    ]),
    {
      id: 'go-settings',
      name: 'Settings',
      mark: <Icon name="settings" className="text-ink-muted" />,
      title: 'Settings',
      act: goTo.openSettings,
    },
    {
      id: 'go-import',
      name: 'Import from Linear',
      mark: <Icon name="under" className="text-ink-muted" />,
      title: 'Import from Linear',
      act: goTo.openImport,
    },
    {
      id: 'go-help',
      name: 'Help and docs',
      mark: <Icon name="document" className="text-ink-muted" />,
      title: 'Help',
      end: 'How Ply works',
      act: goTo.openHelp,
    },
  ]

  const matchCommands = <Row extends Command>(rows: Row[], words: string) =>
    words.length < shortestCommand ? [] : rows.filter(({ name }) => startsEveryWord(name, words))

  return { readCreate, goToRows, matchCommands, error: createDocument.error }
}
