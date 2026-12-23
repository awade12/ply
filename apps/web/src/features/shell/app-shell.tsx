import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import type { ReactNode } from 'react'
import { unfold } from '../../shared/motion/transitions.ts'
import { Button } from '../../shared/ui/button.tsx'
import { Icon } from '../../shared/ui/icon.tsx'
import { AskButton } from '../assistant/ask-button.tsx'
import { SearchButton } from '../quick-menu/search-button.tsx'
import type { Workspace } from '../team/workspace-queries.ts'
import { DockedSidebar } from './sidebar/docked-sidebar.tsx'
import { FloatingSidebar } from './sidebar/floating-sidebar.tsx'
import { SidebarBackdrop } from './sidebar/space/sidebar-backdrop.tsx'
import { useSpace } from './sidebar/space/use-space.ts'
import { useSidebar } from './sidebar/use-sidebar.ts'

type AppShellProps = {
  workspace: Workspace
  header: ReactNode
  toolbar?: ReactNode
  isSeamless?: boolean
  cover?: ReactNode
  children: ReactNode
}

export function AppShell(props: AppShellProps) {
  const { workspace, header, toolbar, isSeamless = false, cover, children } = props
  const sidebar = useSidebar()
  const space = useSpace(workspace.slug)
  const isStill = useReducedMotion()
  const action = sidebar.isDocked ? 'Close the sidebar' : 'Open the sidebar'
  return (
    <div className="relative isolate flex h-dvh overflow-hidden p-2">
      <AnimatePresence initial={false}>
        {sidebar.isDocked && <SidebarBackdrop key="backdrop" workspace={workspace} space={space} />}
        {sidebar.isDocked && <DockedSidebar key="docked" workspace={workspace} space={space} />}
        {sidebar.isFloating && (
          <FloatingSidebar
            key="floating"
            workspace={workspace}
            space={space}
            onClose={sidebar.close}
          />
        )}
      </AnimatePresence>
      <motion.div
        animate={{ x: sidebar.isFloating ? 10 : 0 }}
        className="@container relative isolate flex h-full min-w-0 flex-1 flex-col overflow-hidden rounded-[10px] border border-line bg-panel"
      >
        {cover}
        <header
          className={`flex min-h-12 shrink-0 items-start gap-2 pr-3 pl-2.5 ${isSeamless ? '' : 'border-b border-line'}`}
        >
          <div className="flex h-12 shrink-0 items-center">
            <Button
              look="bare"
              size="icon"
              aria-label={action}
              aria-expanded={sidebar.isDocked || sidebar.isFloating}
              title={`${action} (⌘B)`}
              onClick={sidebar.toggle}
            >
              <Icon name="sidebar" />
            </Button>
          </div>
          <div className="flex min-h-12 min-w-0 flex-1 items-center gap-2">{header}</div>
          <div className="flex h-12 shrink-0 items-center">
            <SearchButton />
            <AskButton />
          </div>
        </header>
        <AnimatePresence initial={false}>
          {toolbar && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 40, opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={isStill ? { duration: 0 } : unfold}
              className="flex shrink-0 items-start gap-1 overflow-x-auto overflow-y-hidden px-3 @max-3xl:mask-r-from-90% @max-3xl:pr-12"
            >
              {toolbar}
            </motion.div>
          )}
        </AnimatePresence>
        <main className={`min-h-0 flex-1 overflow-y-auto ${isSeamless ? 'scroll-fade' : ''}`}>
          {children}
        </main>
      </motion.div>
    </div>
  )
}
