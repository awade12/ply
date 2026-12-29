import { useSuspenseQuery } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { Icon } from '../../shared/ui/icon.tsx'
import { DialogWindow } from '../../shared/window/dialog-window.tsx'
import type { IssueContext } from '../issue/data/issue-context.ts'
import { SettingsPage } from '../settings/settings-page.tsx'
import { TeamAvatar } from '../team/avatar/team-avatar.tsx'
import { TemplateForm, type TemplateStart } from './template-form.tsx'
import { type Template, templatesQuery } from './template-queries.ts'

function describeParts({ issue }: Template) {
  const count = issue.subIssues.length
  if (count === 0) return ''
  return count === 1 ? '1 sub-issue' : `${count} sub-issues`
}

export function TemplatesPage({ context }: { context: IssueContext }) {
  const { workspace } = context
  const { teams } = workspace
  const { data: templates } = useSuspenseQuery(templatesQuery(workspace.id))
  const [start, setStart] = useState<TemplateStart>()
  const nameField = useRef<HTMLInputElement>(null)
  const [firstTeam] = teams
  const close = () => setStart(undefined)
  return (
    <SettingsPage
      title="Templates"
      intro="Start an issue with its text, people and sub-issues already filled in."
    >
      <ul className="-mx-2.5 flex flex-col gap-0.5">
        {teams.flatMap((team) =>
          templates
            .filter(({ teamId }) => teamId === team.id)
            .map((template) => (
              <li key={template.id}>
                <button
                  type="button"
                  onClick={() => setStart(template)}
                  className="flex h-11 w-full items-center gap-3 rounded-[10px] px-2.5 text-left text-sm transition-colors hover:bg-selected"
                >
                  <TeamAvatar id={team.id} teams={teams} className="size-5" />
                  <span className="min-w-0 truncate">{template.name}</span>
                  <span className="flex-1 truncate font-normal text-ink-muted @2xl:min-w-32">
                    {describeParts(template)}
                  </span>
                  <span className="truncate font-normal text-ink-muted @max-2xl:hidden">
                    {team.name}
                  </span>
                </button>
              </li>
            )),
        )}
      </ul>
      {firstTeam && (
        <button
          type="button"
          onClick={() => setStart({ teamId: firstTeam.id })}
          className="-ml-2.5 mt-2 inline-flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-ink-soft transition-colors hover:bg-selected hover:text-ink"
        >
          <Icon name="plus" />
          New template
        </button>
      )}
      <DialogWindow
        title={start?.id ? 'Edit template' : 'New template'}
        isOpen={Boolean(start)}
        onClose={close}
        firstField={nameField}
      >
        {start && (
          <TemplateForm start={start} context={context} nameField={nameField} onDone={close} />
        )}
      </DialogWindow>
    </SettingsPage>
  )
}
