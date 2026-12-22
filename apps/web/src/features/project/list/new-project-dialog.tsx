import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import type { ProjectColor } from '@tracker/contract'
import { type FormEvent, type RefObject, useRef, useState } from 'react'
import { ColorPicker } from '../../../shared/color/color-picker.tsx'
import { Button } from '../../../shared/ui/button.tsx'
import { DialogWindow } from '../../../shared/window/dialog-window.tsx'
import type { Workspace } from '../../team/workspace-queries.ts'
import { ProjectMark } from '../project-tag.tsx'
import { createProject, projectsQuery } from '../projects-query.ts'

type NewProjectDialogProps = {
  workspace: Workspace
  isOpen: boolean
  startName?: string
  onClose: () => void
}

export function NewProjectDialog(props: NewProjectDialogProps) {
  const { workspace, isOpen, startName, onClose } = props
  const nameField = useRef<HTMLInputElement>(null)
  return (
    <DialogWindow title="New project" isOpen={isOpen} onClose={onClose} firstField={nameField}>
      <NewProjectForm
        workspace={workspace}
        startName={startName}
        nameField={nameField}
        onCreated={onClose}
      />
    </DialogWindow>
  )
}

type NewProjectFormProps = {
  workspace: Workspace
  startName?: string
  nameField: RefObject<HTMLInputElement | null>
  onCreated: () => void
}

function NewProjectForm({ workspace, startName, nameField, onCreated }: NewProjectFormProps) {
  const [name, setName] = useState(startName?.slice(0, 80) ?? '')
  const [summary, setSummary] = useState('')
  const [color, setColor] = useState<ProjectColor>('pink')
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const create = useMutation({
    mutationFn: () => createProject(workspace.id, { name, summary, color }),
    onSuccess: async ({ id }) => {
      await queryClient.fetchQuery({ ...projectsQuery(workspace.id), staleTime: 0 })
      await navigate({
        to: '/$workspace/projects/$project',
        params: { workspace: workspace.slug, project: id },
      })
      onCreated()
    },
  })

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!create.isPending) create.mutate()
  }

  return (
    <form onSubmit={submit}>
      <div className="px-6 pt-2 pb-5">
        <input
          ref={nameField}
          aria-label="Name"
          placeholder="Name the project"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={80}
          required
          className="w-full bg-transparent text-xl font-semibold tracking-tight outline-none placeholder:text-ink-muted"
        />
        <textarea
          aria-label="Summary"
          placeholder="What will be different when it's done?"
          value={summary}
          onChange={(event) => setSummary(event.target.value)}
          maxLength={500}
          rows={3}
          className="mt-3 w-full resize-none bg-transparent text-[15px] leading-6 font-normal text-ink-soft outline-none placeholder:text-ink-muted"
        />
      </div>
      <div className="flex min-h-15 items-center gap-4 border-t border-line-strong px-3.5 pl-5">
        <ColorPicker
          value={color}
          onChange={setColor}
          renderMark={(option) => <ProjectMark color={option} />}
        />
        {create.error && (
          <p role="alert" className="text-danger">
            {create.error.message}
          </p>
        )}
        <Button type="submit" look="main" className="ml-auto" disabled={create.isPending}>
          Create project
        </Button>
      </div>
    </form>
  )
}
