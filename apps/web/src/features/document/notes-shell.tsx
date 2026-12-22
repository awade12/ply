import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { AppShell } from '../shell/app-shell.tsx'
import type { Workspace } from '../team/workspace-queries.ts'

type NotesShellProps = { workspace: Workspace; actions: ReactNode; children: ReactNode }

export function NotesShell({ workspace, actions, children }: NotesShellProps) {
  return (
    <AppShell
      isSeamless
      workspace={workspace}
      header={
        <>
          <h1 className="flex-1">
            <Link to="/$workspace/notes" params={{ workspace: workspace.slug }}>
              Notes
            </Link>
          </h1>
          <div className="flex shrink-0 items-center gap-1.5">{actions}</div>
        </>
      }
    >
      {children}
    </AppShell>
  )
}
