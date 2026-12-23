// The server keeps the chat. This holds what's happening right now: the answer as it's written, and problems.
import { useQueryClient } from '@tanstack/react-query'
import type { TurnRequest } from '@tracker/contract'
import { useCallback, useEffect, useRef, useState } from 'react'
import { api, readJson } from '../../../shared/api/client.ts'
import { reloadWork } from '../../../shared/api/reload-work.ts'
import { chatQuery, startNewChat } from '../assistant-queries.ts'
import { readNews } from './read-news.ts'

export function useChat(organizationId: string) {
  const client = useQueryClient()
  const [draft, setDraft] = useState('')
  const [asked, setAsked] = useState<string>()
  const [writing, setWriting] = useState('')
  const [problem, setProblem] = useState<string>()
  const [isWorking, setIsWorking] = useState(false)
  const turn = useRef<AbortController>(undefined)
  const stop = useCallback(() => turn.current?.abort(), [])

  useEffect(() => stop, [stop])

  async function takeTurn(json: TurnRequest) {
    if (turn.current) return
    const { queryKey } = chatQuery(organizationId)
    const controller = new AbortController()
    let isSaved = false
    turn.current = controller
    setIsWorking(true)
    setProblem(undefined)
    if (json.kind === 'ask') setAsked(json.text)
    try {
      const response = await api.workspaces[':organizationId'].assistant.chat.$post(
        { param: { organizationId }, json },
        { init: { signal: controller.signal } },
      )
      if (!response.ok || !response.body) await readJson(Promise.resolve(response))
      else {
        for await (const news of readNews(response.body)) {
          if ('text' in news) setWriting((text) => text + news.text)
          if ('error' in news) setProblem(news.error)
          if ('chat' in news) {
            isSaved = true
            client.setQueryData(queryKey, news.chat)
            void reloadWork(client)
            setAsked(undefined)
            setWriting('')
          }
        }
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        setProblem(error instanceof Error ? error.message : 'Something went wrong. Try again.')
      }
    } finally {
      if (json.kind === 'ask' && !isSaved) setDraft((text) => text || json.text)
      await client.invalidateQueries({ queryKey }).catch(() => undefined)
      turn.current = undefined
      setAsked(undefined)
      setWriting('')
      setIsWorking(false)
    }
  }

  async function startOver() {
    stop()
    setProblem(undefined)
    client.setQueryData(chatQuery(organizationId).queryKey, await startNewChat(organizationId))
  }

  return { draft, setDraft, asked, writing, problem, isWorking, takeTurn, stop, startOver }
}

export type Chat = ReturnType<typeof useChat>
