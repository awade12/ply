// The server keeps the chat. This holds what's happening right now, so an answer goes on while the person looks elsewhere.
import { useQueryClient } from '@tanstack/react-query'
import { type Asked, readJson, runTurn } from '@tracker/client'
import type { TurnRequest } from '@tracker/contract'
import { fetch as streamingFetch } from 'expo/fetch'
import { createContext, type ReactNode, use, useEffect, useMemo, useRef, useState } from 'react'
import { chatQuery } from '../../../shared/data/queries.ts'
import { createApi } from '../../../shared/data/server/create-api.ts'
import { useWork } from '../../../shared/data/work.tsx'
import type { ChosenFile } from '../write/files/prepare-file.ts'
import { useFiles } from '../write/files/use-files.ts'

function useNewChat() {
  const { api, session, workspace } = useWork()
  const streaming = useMemo(
    () => createApi(session, streamingFetch as unknown as typeof fetch),
    [session],
  )
  const client = useQueryClient()
  const [draft, setDraft] = useState('')
  const files = useFiles()
  const [asked, setAsked] = useState<Asked>()
  const [writing, setWriting] = useState('')
  const [problem, setProblem] = useState<string>()
  const [isWorking, setIsWorking] = useState(false)
  const turn = useRef<AbortController>(undefined)
  const param = { organizationId: workspace.id }
  const { queryKey } = chatQuery(api, workspace.id)

  useEffect(() => () => turn.current?.abort(), [])

  async function takeTurn(json: TurnRequest, sent: ChosenFile[] = []) {
    if (turn.current) return
    const controller = new AbortController()
    const { signal } = controller
    turn.current = controller
    setIsWorking(true)
    setProblem(undefined)
    if (json.kind === 'ask') {
      setAsked({ text: json.text, files: sent.map(({ name }) => name) })
    }
    const { isSaved, problem: found } = await runTurn({
      send: () =>
        streaming.workspaces[':organizationId'].assistant.chat.$post(
          { param, json },
          { init: { signal } },
        ),
      signal,
      onText: (text) => setWriting((current) => current + text),
      onChat: (chat) => {
        client.setQueryData(queryKey, chat)
        setAsked(undefined)
        setWriting('')
      },
    })
    setProblem(found)
    if (json.kind === 'ask' && !isSaved) {
      setDraft((text) => text || json.text)
      files.putBack(sent)
    }
    await client.invalidateQueries().catch(() => undefined)
    turn.current = undefined
    setAsked(undefined)
    setWriting('')
    setIsWorking(false)
  }

  function ask(page?: string) {
    const text = draft.trim()
    if (!text || isWorking || files.isAdding) return
    const { timeZone } = Intl.DateTimeFormat().resolvedOptions()
    const sent = files.files
    const attached = sent.map(({ name, data }) => ({ name, data }))
    setDraft('')
    files.clear()
    void takeTurn({ kind: 'ask', text, files: attached, page, timeZone }, sent)
  }

  const stop = () => turn.current?.abort()

  async function startOver() {
    stop()
    setProblem(undefined)
    try {
      const empty = await readJson(
        api.workspaces[':organizationId'].assistant.chat.$delete({ param }),
      )
      client.setQueryData(queryKey, empty)
    } catch (error) {
      setProblem(error instanceof Error ? error.message : undefined)
    }
  }

  return {
    draft,
    setDraft,
    files,
    asked,
    writing,
    problem,
    isWorking,
    ask,
    takeTurn,
    stop,
    startOver,
  }
}

const ChatContext = createContext<ReturnType<typeof useNewChat> | undefined>(undefined)

export function ChatProvider({ children }: { children: ReactNode }) {
  return <ChatContext value={useNewChat()}>{children}</ChatContext>
}

export function useChat() {
  const chat = use(ChatContext)
  if (!chat) throw new Error('ChatProvider is missing')
  return chat
}
