// Says how each kind of waiting change is sent, then picks up what was still waiting when the app was closed.
import { type QueryClient, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { findWaitingFolder, openFile } from '../../shared/data/offline/saved-file.ts'
import { keepWaiting } from '../../shared/data/offline/waiting.ts'
import { createSendChange } from '../../shared/data/use-change-issue.ts'
import { useWork } from '../../shared/data/work.tsx'
import { createSendIssue } from '../create/create-issue.ts'
import { createAddComment } from '../issue/activity/add-comment.ts'
import { createFinishMention } from '../move/mention/finish-mention.ts'

function register(client: QueryClient, { api, userId, folder }: Registered) {
  const change = createSendChange(client, api, userId)
  const create = createSendIssue(client, api, folder)
  const comment = createAddComment(client, api, userId)
  const mention = createFinishMention(client, api)
  client.setMutationDefaults(change.mutationKey, change)
  client.setMutationDefaults(create.mutationKey, create)
  client.setMutationDefaults(comment.mutationKey, comment)
  client.setMutationDefaults(mention.mutationKey, mention)
}

type Registered = Pick<ReturnType<typeof useWork>, 'api' | 'userId'> & {
  folder: ReturnType<typeof findWaitingFolder>
}

export function WaitingChanges() {
  const { api, session, userId } = useWork()
  const client = useQueryClient()
  useEffect(() => {
    const folder = findWaitingFolder(session.address, userId)
    register(client, { api, userId, folder })
    return keepWaiting(client, openFile(folder, 'changes'))
  }, [client, api, session.address, userId])
  return null
}
