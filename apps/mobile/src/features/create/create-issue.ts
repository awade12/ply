import type { QueryClient } from '@tanstack/react-query'
import { type Client, readJson } from '@tracker/client'
import type { CreateIssueInput } from '@tracker/contract'
import type { Directory } from 'expo-file-system'
import { sendLater } from '../../shared/data/offline/send-later.ts'
import { writeDescription } from '../../shared/writing/editor/phone-markdown.ts'
import type { Row } from '../../shared/writing/rows/rows.ts'
import { dropPhotos, sendPhotos } from './waiting-photos.ts'

export type WaitingIssue = { id: string; teamId: string; draft: CreateIssueInput; rows: Row[] }

export const createSendIssue = (client: QueryClient, api: Client, folder: Directory) => ({
  ...sendLater(client),
  mutationKey: ['create-issue'],
  meta: { failed: "Your new issue wasn't saved" },
  mutationFn: async (waiting: WaitingIssue) => {
    const { id, teamId, draft } = waiting
    const description = writeDescription(await sendPhotos(api, folder, waiting)).trim()
    const json = { ...draft, id, description }
    return readJson(api.teams[':teamId'].issues.$post({ param: { teamId }, json }))
  },
  onSettled: (_saved: unknown, _error: unknown, { id }: WaitingIssue) => {
    dropPhotos(folder, id)
    return client.invalidateQueries()
  },
})
