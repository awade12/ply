import type { ReactNode } from 'react'
import { AppShell } from '../shell/app-shell.tsx'
import type { Workspace } from '../team/workspace-queries.ts'
import { SettingsSideMenu, SettingsTabs } from './settings-menu.tsx'

type SettingsShellProps = { workspace: Workspace; children: ReactNode }

export function SettingsShell({ workspace, children }: SettingsShellProps) {
  return (
    <AppShell
      isSeamless
      workspace={workspace}
      header={
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-8 @3xl:flex-nowrap">
          <span className="flex h-12 items-center">Settings</span>
          <SettingsTabs workspace={workspace.slug} />
        </div>
      }
    >
      <div className="flex h-full">
        <SettingsSideMenu workspace={workspace.slug} />
        <div className="scroll-fade min-w-0 flex-1 overflow-y-auto">{children}</div>
      </div>
    </AppShell>
  )
}
