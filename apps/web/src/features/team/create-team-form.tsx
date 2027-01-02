import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import type { Workspace } from '@tracker/client'
import { motion } from 'motion/react'
import { type FormEvent, useState } from 'react'
import { cascade, rise } from '../../shared/motion/transitions.ts'
import { Button } from '../../shared/ui/button.tsx'
import { TextField } from '../../shared/ui/text-field.tsx'
import { createTeam, createWorkspace } from './create-workspace.ts'
import { StuckPicker } from './stuck-picker.tsx'
import { workspacesQuery } from './workspace-queries.ts'

const maxSuggestedCode = 3
const suggestCode = (name: string) =>
  name
    .replace(/[^a-z0-9]/gi, '')
    .slice(0, maxSuggestedCode)
    .toUpperCase()

export function CreateTeamForm({ workspace }: { workspace?: Workspace }) {
  const [workspaceName, setWorkspaceName] = useState('')
  const [teamName, setTeamName] = useState('')
  const [typedCode, setTypedCode] = useState<string>()
  const [stuckAfterDays, setStuckAfterDays] = useState<number | null>(5)
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const code = typedCode ?? suggestCode(teamName)

  const create = useMutation({
    mutationFn: async () => {
      const home = workspace ?? (await createWorkspace(workspaceName))
      try {
        const team = await createTeam({
          organizationId: home.id,
          name: teamName,
          code,
          stuckAfterDays,
        })
        return { workspace: home.slug, team: team.code }
      } finally {
        await queryClient.invalidateQueries(workspacesQuery)
      }
    },
    onSuccess: (params) => navigate({ to: '/$workspace/$team', params }),
  })

  function submit(event: FormEvent) {
    event.preventDefault()
    create.mutate()
  }

  return (
    <motion.form
      variants={cascade}
      initial="hidden"
      animate="shown"
      onSubmit={submit}
      className="mx-auto flex w-full max-w-[520px] flex-col gap-7 px-5 py-24"
    >
      <motion.header variants={rise}>
        {workspace && <p className="text-sm text-ink-muted">{workspace.name}</p>}
        <h1 className="mt-2 text-title font-semibold">Create a team</h1>
        <p className="mt-1.5 text-[15px] leading-6 font-normal text-ink-soft">
          A team has its own issues, cycles and backlog.
        </p>
      </motion.header>
      {!workspace && (
        <motion.div variants={rise}>
          <TextField
            label="Workspace name"
            placeholder="Your company or project"
            value={workspaceName}
            onChange={(event) => setWorkspaceName(event.target.value)}
            required
          />
        </motion.div>
      )}
      <motion.div variants={rise} className="grid grid-cols-[1fr_160px] items-start gap-3">
        <TextField
          label="Team name"
          placeholder="App"
          value={teamName}
          onChange={(event) => setTeamName(event.target.value)}
          required
        />
        <TextField
          label="Short code"
          placeholder="APP"
          hint={code ? `First issue: ${code}-1` : undefined}
          value={code}
          onChange={(event) => setTypedCode(event.target.value.toUpperCase())}
          pattern="[A-Z][A-Z0-9]{1,4}"
          title="2 to 5 letters or numbers, starting with a letter"
          required
        />
      </motion.div>
      <motion.div variants={rise}>
        <StuckPicker value={stuckAfterDays} onChange={setStuckAfterDays} />
      </motion.div>
      <motion.div variants={rise} className="flex items-center gap-4">
        <Button type="submit" look="main" size="large" disabled={create.isPending}>
          Create team
        </Button>
        {create.error && (
          <p role="alert" className="text-danger">
            {create.error.message}
          </p>
        )}
      </motion.div>
    </motion.form>
  )
}
