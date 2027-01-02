// The page closes at once and the issue is sent behind it, so anything the server would refuse is checked here first.
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { listHolders } from '@tracker/client'
import { type CreateIssueInput, createIssueInput } from '@tracker/contract'
import { randomUUID } from 'expo-crypto'
import { useState } from 'react'
import { useLastTeam } from '../../shared/data/last-team.ts'
import { findWaitingFolder } from '../../shared/data/offline/saved-file.ts'
import { useWork } from '../../shared/data/work.tsx'
import { readDescription, writeDescription } from '../../shared/writing/editor/phone-markdown.ts'
import { useRows } from '../../shared/writing/editor/use-rows.ts'
import { canWrite, readText } from '../../shared/writing/rows/row-text.ts'
import { readRows } from '../../shared/writing/rows/rows.ts'
import type { Asked } from './ask-for-issue.ts'
import { createSendIssue } from './create-issue.ts'
import { keepPhotos, standInForPhotos } from './waiting-photos.ts'

type Draft = Required<
  Pick<CreateIssueInput, 'title' | 'priority' | 'holderId' | 'dueOn' | 'labelIds'>
>

const blank: Draft = {
  title: '',
  priority: 'none',
  holderId: null,
  dueOn: null,
  labelIds: [],
}

export function useNewIssue(asked: Asked | undefined, onCreated: (issueId: string) => void) {
  const { api, workspace, session, userId } = useWork()
  const folder = findWaitingFolder(session.address, userId)
  const { team, chooseTeam } = useLastTeam()
  const [draft, setDraft] = useState({ ...blank, title: asked?.title ?? '' })
  const [problem, setProblem] = useState<string>()
  const editor = useRows(
    () =>
      asked?.blocks
        ? readRows({ type: 'doc', content: [...asked.blocks, { type: 'paragraph' }] })
        : readDescription(''),
    () => undefined,
  )
  const { rows } = editor
  const people = team ? listHolders(workspace.people, [team.id]) : []
  const send = useMutation(createSendIssue(useQueryClient(), api, folder))

  function create() {
    if (!team) return
    const checked = { ...draft, title: draft.title.replace(/\s+/g, ' ').trim() }
    const { error } = createIssueInput.safeParse({
      ...checked,
      description: writeDescription(standInForPhotos(rows)),
    })
    if (error) return setProblem(error.issues[0]?.message)
    try {
      const id = randomUUID()
      send.mutate({ id, teamId: team.id, draft: checked, rows: keepPhotos(folder, id, rows) })
      onCreated(id)
    } catch {
      setProblem("One of the pictures couldn't be kept. Take it out and add it again.")
    }
  }

  function changeTeam(id: string) {
    chooseTeam(id)
    const canHold = listHolders(workspace.people, [id]).some((one) => one.id === draft.holderId)
    if (!canHold) setDraft({ ...draft, holderId: null })
  }

  return {
    team,
    people,
    draft,
    editor,
    problem,
    canCreate: Boolean(team && draft.title.trim()) && !send.isPending,
    hasWords:
      Boolean(draft.title.trim()) ||
      rows.some((row) => !canWrite(row) || readText(row.block).trim()),
    change: (next: Partial<Draft>) => setDraft((current) => ({ ...current, ...next })),
    changeTeam,
    create,
  }
}

export type NewIssue = ReturnType<typeof useNewIssue>
