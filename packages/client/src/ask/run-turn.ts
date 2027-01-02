// Follows one turn of the Ply agent to its end. `isSaved` says whether the server kept what the person asked.
import type { AssistantChat } from '@tracker/contract'
import type { ClientResponse } from 'hono/client'
import { readJson } from '../api/read-json.ts'
import { readNews } from './read-news.ts'

type Turn = {
  send: () => Promise<ClientResponse<unknown>>
  signal: AbortSignal
  onText: (text: string) => void
  onChat: (chat: AssistantChat) => void
}

export async function runTurn({ send, signal, onText, onChat }: Turn) {
  let isSaved = false
  let problem: string | undefined
  try {
    const response = await send()
    if (!response.ok || !response.body) await readJson(Promise.resolve(response))
    else {
      for await (const news of readNews(response.body)) {
        if ('text' in news) onText(news.text)
        if ('error' in news) {
          problem = news.error
          if (news.isUndone) isSaved = false
        }
        if ('chat' in news) {
          isSaved = true
          onChat(news.chat)
        }
      }
    }
  } catch (error) {
    if (!signal.aborted) {
      problem = error instanceof Error ? error.message : 'Something went wrong. Try again.'
    }
  }
  return { isSaved, problem }
}
