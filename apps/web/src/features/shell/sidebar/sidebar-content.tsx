import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Avatar } from '../../../shared/ui/avatar.tsx'
import { Button } from '../../../shared/ui/button.tsx'
import { Icon } from '../../../shared/ui/icon.tsx'
import { sessionQuery } from '../../account/session-query.ts'
import { useSignOut } from '../../account/use-sign-out.ts'
import { movesQuery } from '../../move/moves-query.ts'
import { useProjects } from '../../project/project-tag.tsx'
import { WorkspaceLogo } from '../../team/avatar/workspace-logo.tsx'
import type { Workspace } from '../../team/workspace-queries.ts'
import { useLayout } from './arrange/use-layout.ts'
import { ProjectGroup } from './group/project-group.tsx'
import { TeamLinks } from './group/team-links.tsx'
import { TeamSwitcher } from './group/team-switcher.tsx'
import { useOpenTeam } from './group/use-open-team.ts'
import { SidebarLink } from './sidebar-item.tsx'

type SidebarContentProps = { workspace: Workspace; onLeave: () => void }

export function SidebarContent({ workspace, onLeave }: SidebarContentProps) {
  const signOut = useSignOut()
  const layout = useLayout(workspace)
  const params = { workspace: workspace.slug }
  const { data: session } = useQuery(sessionQuery)
  const user = workspace.people.find(({ id }) => id === session?.data?.user.id)
  const { data: moves } = useQuery(movesQuery(workspace.id))
  const moveCount = moves?.yours.length ?? 0
  const isStill = useReducedMotion()
  const allProjects = useProjects(workspace)
  const team = useOpenTeam(workspace, allProjects)
  const projects = allProjects.filter(
    ({ status, teamIds }) =>
      status !== 'done' && team && (teamIds.length === 0 || teamIds.includes(team.id)),
  )

  return (
    <>
      <Link
        to="/$workspace/settings/workspace"
        params={params}
        title="Workspace settings"
        onClick={onLeave}
        className="flex h-9 shrink-0 items-center gap-2.5 rounded-lg px-2.5 text-sm font-semibold transition-colors hover:bg-ink/8"
      >
        <WorkspaceLogo workspace={workspace} />
        <span className="min-w-0 flex-1 truncate">{workspace.name}</span>
      </Link>
      <div className="mt-6 flex shrink-0 flex-col gap-0.5 [&>a]:text-ink [&>a:hover]:bg-ink/8 [&>a[aria-current=page]]:bg-ink/12 [&>a>span:first-child]:text-ink-soft">
        <SidebarLink
          mark={<Icon name="arrow" />}
          to="/$workspace/your-move"
          params={params}
          onClick={onLeave}
        >
          Your move
          {moveCount > 0 && <span className="ml-auto text-accent">{moveCount}</span>}
        </SidebarLink>
        <SidebarLink
          mark={<Icon name="project" />}
          to="/$workspace/projects"
          params={params}
          activeOptions={{ exact: true }}
          onClick={onLeave}
        >
          All projects
        </SidebarLink>
        <SidebarLink
          mark={<Icon name="document" />}
          to="/$workspace/notes"
          params={params}
          activeOptions={{ includeSearch: false }}
          onClick={onLeave}
        >
          Notes
        </SidebarLink>
      </div>
      {team && (
        <>
          <div className="mt-5 mb-0.5 shrink-0">
            <TeamSwitcher team={team} workspace={workspace} onLeave={onLeave} />
          </div>
          <div className="scroll-fade min-h-0 flex-1 overflow-y-auto">
            <AnimatePresence initial={false} mode="wait">
              <motion.div
                key={team.id}
                initial={{ opacity: 0, y: isStill ? 0 : 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: isStill ? 0 : 0.14 }}
              >
                <TeamLinks team={team} workspace={workspace} onLeave={onLeave} />
                <ProjectGroup
                  title={`Projects in ${team.name}`}
                  projects={projects}
                  workspace={workspace.slug}
                  layout={layout}
                  onLeave={onLeave}
                />
              </motion.div>
            </AnimatePresence>
          </div>
        </>
      )}
      <div className="flex shrink-0 flex-col gap-0.5 mt-auto pt-2">
        <SidebarLink
          mark={<Icon name="settings" />}
          to="/$workspace/settings"
          params={params}
          onClick={onLeave}
        >
          Settings
        </SidebarLink>
        <div className="flex h-9 items-center gap-2.5 pl-2.5">
          <Avatar person={user} />
          <span className="min-w-0 flex-1 truncate text-ink-soft">{user?.name}</span>
          <Button look="bare" size="icon" aria-label="Sign out" title="Sign out" onClick={signOut}>
            <Icon name="leave" />
          </Button>
        </div>
      </div>
    </>
  )
}
