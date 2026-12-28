import { useMutation, useQueryClient } from '@tanstack/react-query'
import { type FormEvent, useEffect, useRef, useState } from 'react'
import { Avatar } from '../../../shared/ui/avatar.tsx'
import { Button } from '../../../shared/ui/button.tsx'
import { ChoiceMenu } from '../../../shared/ui/choice-menu.tsx'
import { Icon } from '../../../shared/ui/icon.tsx'
import { useOpenCycle } from '../../cycle/cycles-query.ts'
import { shortenName } from '../../person/describe-person.ts'
import { chooseHolder } from '../../person/holder-choices.tsx'
import type { IssueContext } from '../data/issue-context.ts'
import { createIssue, type Issue } from '../data/issue-queries.ts'
import { describeDue } from '../due/describe-due.ts'
import { DueMenu } from '../due/due-menu.tsx'
import { LabelMark, LabelNames } from '../label/label-mark.tsx'
import { LabelMenu } from '../label/label-menu.tsx'

type AddSubIssueProps = { parent: Issue; context: IssueContext; onStop: () => void }

export function AddSubIssue({ parent, context, onStop }: AddSubIssueProps) {
  const { workspace, userId } = context
  const titleField = useRef<HTMLInputElement>(null)
  const [title, setTitle] = useState('')
  const [holderId, setHolderId] = useState<string | null>(null)
  const [dueOn, setDueOn] = useState<string | null>(null)
  const [labelIds, setLabelIds] = useState<string[]>([])
  const openCycle = useOpenCycle(parent.teamId)
  const queryClient = useQueryClient()

  const create = useMutation({
    scope: { id: 'add-sub-issue' },
    mutationFn: (newTitle: string) =>
      createIssue(parent.teamId, {
        title: newTitle,
        holderId,
        dueOn,
        labelIds,
        parentId: parent.id,
        projectId: parent.projectId,
        cycleId: parent.cycleId === openCycle?.id ? parent.cycleId : null,
      }),
    onSuccess: () =>
      Promise.all(
        [['issue'], ['issues'], ['moves'], ['projects']].map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      ),
    onError: (_error, failedTitle) => setTitle((current) => current || failedTitle),
  })

  useEffect(() => titleField.current?.focus(), [])

  function submit(event: FormEvent) {
    event.preventDefault()
    const newTitle = title.trim()
    if (!newTitle) return
    create.mutate(newTitle)
    setTitle('')
  }

  const holder = workspace.people.find(({ id }) => id === holderId)

  return (
    <form onSubmit={submit} className="my-1 rounded-[10px] bg-popup p-1.5">
      <input
        ref={titleField}
        aria-label="Sub-issue title"
        placeholder="What needs doing?"
        value={title}
        maxLength={200}
        onChange={(event) => setTitle(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') onStop()
        }}
        className="h-9 w-full bg-transparent px-1.5 text-sm outline-none placeholder:font-normal placeholder:text-ink-muted"
      />
      <div className="flex flex-wrap items-center">
        <ChoiceMenu
          selected={holderId}
          choices={chooseHolder(workspace.people, userId, parent.teamId)}
          onChoose={setHolderId}
          nextField={titleField}
          trigger={
            <Button look="bare" className="px-1.5">
              <Avatar person={holder} />
              {holder ? (holder.id === userId ? 'You' : shortenName(holder)) : 'Whose move'}
            </Button>
          }
        />
        <DueMenu
          value={dueOn}
          onChange={setDueOn}
          nextField={titleField}
          trigger={
            <Button look="bare" className="px-1.5">
              <Icon name="calendar" />
              {dueOn ? describeDue(dueOn) : 'Due date'}
            </Button>
          }
        />
        <LabelMenu
          workspace={workspace}
          value={labelIds}
          onChange={setLabelIds}
          nextField={titleField}
          trigger={
            <Button look="bare" className="px-1.5" aria-label="Labels">
              {labelIds.length > 0 ? (
                <LabelNames workspace={workspace} labelIds={labelIds} limit={2} />
              ) : (
                <>
                  <LabelMark />
                  Labels
                </>
              )}
            </Button>
          }
        />
        <span className="ml-auto px-1.5 text-xs font-normal text-ink-muted @max-2xl:hidden">
          Enter to add, Esc to stop
        </span>
        <span className="ml-auto flex @2xl:hidden">
          <Button type="submit" look="bare" className="text-ink">
            Add
          </Button>
        </span>
      </div>
      {create.error && (
        <p role="alert" className="px-1.5 py-1 text-danger">
          {create.error.message}
        </p>
      )}
    </form>
  )
}
