import { EditableText } from '../../../shared/text/editable-text.tsx'
import type { Workspace } from '../../team/workspace-queries.ts'
import { LogoSetting } from '../logo/logo-setting.tsx'
import { SettingRow, SettingsPage, settingText } from '../settings-page.tsx'
import { useChangeWorkspace } from '../settings-queries.ts'

export function WorkspacePage({ workspace }: { workspace: Workspace }) {
  const change = useChangeWorkspace(workspace.id)
  const canEdit = workspace.role === 'owner' || workspace.role === 'admin'
  return (
    <SettingsPage
      title="Workspace"
      intro="The home for all your teams, projects and docs."
      error={change.error}
    >
      <SettingRow
        label="Name"
        hint={canEdit ? undefined : 'Only an owner or admin can change this'}
      >
        {canEdit ? (
          <EditableText
            label="Workspace name"
            value={workspace.name}
            maxLength={60}
            isRequired
            onSave={(name) => change.mutate({ name })}
            className={settingText}
          />
        ) : (
          <p className={`py-1 ${settingText}`}>{workspace.name}</p>
        )}
      </SettingRow>
      {canEdit && <LogoSetting workspace={workspace} />}
      <SettingRow label="Web address">
        <p className={`truncate py-1 ${settingText}`}>
          {window.location.host}/{workspace.slug}
        </p>
      </SettingRow>
    </SettingsPage>
  )
}
