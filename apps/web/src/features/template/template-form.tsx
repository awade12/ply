import { type FormEvent, type RefObject, useState } from 'react'
import { Button } from '../../shared/ui/button.tsx'
import { ChipMenu } from '../issue/create/chip-menu.tsx'
import { DraftFields } from '../issue/create/draft/draft-fields.tsx'
import {
  type IssueDraft,
  keepHolders,
  listNamedParts,
  startDraft,
} from '../issue/create/draft/issue-draft.ts'
import { FirstMove } from '../issue/create/first-move.tsx'
import type { IssueContext } from '../issue/data/issue-context.ts'
import { listHolders } from '../person/describe-person.ts'
import { TeamAvatar } from '../team/avatar/team-avatar.tsx'
import { type Template, useDeleteTemplate, useSaveTemplate } from './template-queries.ts'

export type TemplateStart = Partial<Template> & Pick<Template, 'teamId'>

type TemplateFormProps = {
  start: TemplateStart
  context: IssueContext
  nameField: RefObject<HTMLInputElement | null>
  onDone: () => void
}

export function TemplateForm({ start, context, nameField, onDone }: TemplateFormProps) {
  const { workspace, userId } = context
  const { people, teams } = workspace
  const { id } = start
  const [name, setName] = useState(start.name ?? '')
  const [teamId, setTeamId] = useState(start.teamId)
  const [draft, setDraft] = useState(() => startDraft(start.issue))
  const [isDeleting, setIsDeleting] = useState(false)
  const save = useSaveTemplate(onDone)
  const remove = useDeleteTemplate(onDone)
  const isBusy = save.isPending || remove.isPending
  const error = save.error ?? remove.error
  const change = (next: Partial<IssueDraft>) => setDraft((current) => ({ ...current, ...next }))

  function chooseTeam(id: string) {
    setTeamId(id)
    setDraft((current) => keepHolders(current, listHolders(people, [id])))
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (isBusy) return
    const title = draft.title.trim() || name
    save.mutate({ id, teamId, name, issue: { ...draft, title, subIssues: listNamedParts(draft) } })
  }

  return (
    <form
      onSubmit={submit}
      onKeyDown={(event) => {
        if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
          event.currentTarget.requestSubmit()
        }
      }}
    >
      <div className="flex flex-col px-6 pt-1 pb-5">
        <input
          ref={nameField}
          aria-label="Template name"
          placeholder="Name this template"
          value={name}
          maxLength={80}
          required
          onChange={(event) => setName(event.target.value)}
          className="mb-3 w-full bg-transparent text-ink-soft outline-none placeholder:text-ink-muted"
        />
        <DraftFields
          draft={draft}
          hasParts
          titleHint={name.trim() || 'Issue title'}
          teamId={teamId}
          context={context}
          onChange={change}
          firstChips={
            !id &&
            teams.length > 1 && (
              <ChipMenu
                name="Team"
                value={teamId}
                choices={teams.map((team) => ({
                  value: team.id,
                  label: team.name,
                  mark: <TeamAvatar id={team.id} teams={teams} />,
                }))}
                onChange={chooseTeam}
              />
            )
          }
        />
      </div>
      <FirstMove
        people={listHolders(people, [teamId])}
        userId={userId}
        value={draft.holderId}
        onChange={(holderId) => change({ holderId })}
      />
      {error && (
        <p role="alert" className="px-6 pb-3 text-danger">
          {error.message}
        </p>
      )}
      {isDeleting && (
        <p className="px-6 pb-3 font-normal text-ink-soft">
          Issues you made from it stay. You can’t undo this.
        </p>
      )}
      <div className="flex h-15 items-center gap-2 border-t border-line-strong px-3.5">
        {isDeleting && id ? (
          <>
            <Button look="bare" onClick={() => setIsDeleting(false)}>
              Keep it
            </Button>
            <Button className="text-danger!" disabled={isBusy} onClick={() => remove.mutate(id)}>
              Delete template
            </Button>
          </>
        ) : (
          <>
            {id && (
              <Button look="bare" onClick={() => setIsDeleting(true)}>
                Delete
              </Button>
            )}
            <Button type="submit" look="main" disabled={isBusy} className="ml-auto">
              Save template
            </Button>
          </>
        )}
      </div>
    </form>
  )
}
