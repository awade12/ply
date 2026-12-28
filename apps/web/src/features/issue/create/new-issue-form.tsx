import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { CreateIssueInput, IssueStatus } from '@tracker/contract'
import { type FormEvent, type RefObject, useState } from 'react'
import { Button } from '../../../shared/ui/button.tsx'
import { Icon } from '../../../shared/ui/icon.tsx'
import { chooseCycle } from '../../cycle/cycle-choices.tsx'
import { useOpenCycle } from '../../cycle/cycles-query.ts'
import { listHolders, shortenName } from '../../person/describe-person.ts'
import { TeamAvatar } from '../../team/avatar/team-avatar.tsx'
import type { Team } from '../../team/workspace-queries.ts'
import { templatesQuery } from '../../template/template-queries.ts'
import type { IssueContext } from '../data/issue-context.ts'
import { type CreatedIssue, createIssue } from '../data/issue-queries.ts'
import { describeDue } from '../due/describe-due.ts'
import { DueMenu } from '../due/due-menu.tsx'
import { statusChoices } from '../marks/choices.tsx'
import { ChipButton } from './chip-button.tsx'
import { ChipMenu } from './chip-menu.tsx'
import { DraftFields } from './draft/draft-fields.tsx'
import {
  type IssueDraft,
  keepHolders,
  listNamedParts,
  startDraft,
  startFrom,
} from './draft/issue-draft.ts'
import { FirstMove } from './first-move.tsx'

export type IssueStart = { team: Team } & Partial<
  Pick<CreateIssueInput, 'title' | 'status' | 'projectId' | 'cycleId' | 'parentId'>
>

type NewIssueFormProps = {
  context: IssueContext
  start: IssueStart
  titleField: RefObject<HTMLTextAreaElement | null>
  onCreated: (issue: CreatedIssue) => void
}

export function NewIssueForm({ context, start, titleField, onCreated }: NewIssueFormProps) {
  const { workspace, userId } = context
  const { people, teams } = workspace
  const [blank] = useState(() =>
    startDraft({ title: start.title ?? '', projectId: start.projectId ?? null }),
  )
  const [teamId, setTeamId] = useState(start.team.id)
  const [templateId, setTemplateId] = useState<string | null>(null)
  const [origin, setOrigin] = useState(blank)
  const [draft, setDraft] = useState(blank)
  const [status, setStatus] = useState<IssueStatus>(start.status ?? 'todo')
  const [cycleId, setCycleId] = useState(start.cycleId ?? null)
  const [dueOn, setDueOn] = useState<string | null>(null)
  const { data: templates = [] } = useQuery(templatesQuery(workspace.id))
  const openCycle = useOpenCycle(teamId)
  const queryClient = useQueryClient()
  const ownTemplates = start.parentId ? [] : templates.filter((each) => each.teamId === teamId)
  const { holderId } = draft

  const create = useMutation({
    mutationFn: () =>
      createIssue(teamId, {
        ...draft,
        subIssues: listNamedParts(draft),
        status,
        cycleId,
        parentId: start.parentId,
        dueOn,
      }),
    onSuccess: async (created) => {
      await Promise.all(
        [['issues'], ['issue'], ['moves'], ['projects']].map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      )
      onCreated(created)
    },
  })

  const holder = people.find(({ id }) => id === holderId)
  const passes = holder && holder.id !== userId
  const action = passes ? `Create and pass to ${shortenName(holder)}` : 'Create issue'
  const change = (next: Partial<IssueDraft>) => setDraft((current) => ({ ...current, ...next }))

  function chooseTemplate(id: string | null) {
    const template = templates.find((each) => each.id === id)
    const next = template
      ? startDraft({
          ...template.issue,
          projectId: template.issue.projectId ?? blank.projectId,
        })
      : blank
    setTemplateId(id)
    setOrigin(next)
    setDraft(startFrom(next, draft, origin))
  }

  function chooseTeam(id: string) {
    setTeamId(id)
    setCycleId(null)
    if (templateId) chooseTemplate(null)
    setDraft((current) => keepHolders(current, listHolders(people, [id])))
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!create.isPending) create.mutate()
  }

  const firstChips = (
    <>
      {teams.length > 1 && !start.parentId && (
        <ChipMenu
          name="Team"
          value={teamId}
          choices={teams.map(({ id, name }) => ({
            value: id,
            label: name,
            mark: <TeamAvatar id={id} teams={teams} />,
          }))}
          onChange={chooseTeam}
        />
      )}
      {ownTemplates.length > 0 && (
        <ChipMenu
          name="Template"
          value={templateId}
          choices={[
            { value: null, label: 'No template', mark: <Icon name="template" /> },
            ...ownTemplates.map(({ id, name }) => ({
              value: id,
              label: name,
              mark: <Icon name="template" />,
            })),
          ]}
          onChange={chooseTemplate}
        />
      )}
      <ChipMenu name="Status" value={status} choices={statusChoices} onChange={setStatus} />
      <DueMenu
        value={dueOn}
        onChange={setDueOn}
        trigger={
          <ChipButton>
            <Icon name="calendar" />
            {dueOn ? describeDue(dueOn) : 'Due date'}
          </ChipButton>
        }
      />
    </>
  )

  return (
    <form
      onSubmit={submit}
      onKeyDown={(event) => {
        if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
          event.currentTarget.requestSubmit()
        }
      }}
    >
      <div className="flex flex-col px-6 pt-2 pb-5">
        <DraftFields
          draft={draft}
          startKey={templateId ?? 'blank'}
          hasParts={draft.subIssues.length > 0 || origin.subIssues.length > 0}
          titleHint="What needs doing?"
          isTitleRequired
          titleField={titleField}
          teamId={teamId}
          context={context}
          onChange={change}
          firstChips={firstChips}
          lastChips={
            openCycle && (
              <ChipMenu
                name="Cycle"
                value={cycleId}
                choices={chooseCycle(openCycle)}
                onChange={setCycleId}
              />
            )
          }
        />
      </div>
      <FirstMove
        people={listHolders(people, [teamId])}
        userId={userId}
        value={holderId}
        onChange={(next) => change({ holderId: next })}
      />
      <div className="flex h-15 items-center justify-end gap-4 border-t border-line-strong px-3.5">
        {create.error && (
          <p role="alert" className="text-danger">
            {create.error.message}
          </p>
        )}
        <Button type="submit" look="main" layout disabled={create.isPending} className="min-w-0">
          <span className="truncate">{action}</span>
        </Button>
      </div>
    </form>
  )
}
