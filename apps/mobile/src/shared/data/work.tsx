// Everything behind the sign-in reads who is here, where they work and how to reach the server from this one place.
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiError, type Client, type IssueContext, readJson } from '@tracker/client'
import * as SecureStore from 'expo-secure-store'
import {
  createContext,
  type ReactNode,
  use,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { type Session, useSession } from '../../features/account/session.tsx'
import { EmptyPage } from '../surface/empty-page.tsx'
import { openReading } from './offline/reading.ts'
import { eraseFolder, findWaitingFolder } from './offline/saved-file.ts'
import { userQuery, workspacesQuery } from './queries.ts'
import { createApi } from './server/create-api.ts'
import { useLiveUpdates } from './server/live-updates.ts'
import { useIsSlow } from './use-is-slow.ts'

const storageKey = 'workspace'

type Work = IssueContext & {
  api: Client
  session: Session
  email: string
  workspaces: IssueContext['workspace'][]
  chooseWorkspace: (id: string) => void
  signOut: () => void
}

const WorkContext = createContext<Work | undefined>(undefined)

type WorkProviderProps = { session: Session; children: ReactNode }

export function WorkProvider({ session, children }: WorkProviderProps) {
  const { endSession } = useSession()
  const queryClient = useQueryClient()
  const api = useMemo(() => createApi(session), [session])
  const [reading] = useState(() => openReading(queryClient, session.address))
  const [chosenId, setChosenId] = useState(() => SecureStore.getItem(storageKey))
  const { data: user, error: userError } = useQuery(userQuery(api))
  const { data: workspaces, error, refetch } = useQuery(workspacesQuery(api))
  const problem = userError ?? error
  const isSlow = useIsSlow(!(user && workspaces))
  const isSignedOut = problem instanceof ApiError && problem.status === 401
  const workspace = workspaces?.find(({ id }) => id === chosenId) ?? workspaces?.[0]

  const leave = useCallback(() => {
    reading.erase()
    queryClient.clear()
    endSession()
  }, [reading, queryClient, endSession])

  useEffect(() => reading.keep(), [reading])

  useEffect(() => {
    if (isSignedOut) leave()
  }, [isSignedOut, leave])

  function signOut() {
    void readJson(api.phone.sessions.$delete()).catch(() => undefined)
    if (user) eraseFolder(findWaitingFolder(session.address, user.id))
    leave()
  }

  if ((problem || isSlow) && !(user && workspaces)) {
    return (
      <EmptyPage
        title="Can't reach your Ply"
        text={`${session.address} isn't answering. Check your connection and try again.`}
        action="Try again"
        onAction={() => void queryClient.resetQueries()}
        other="Sign out"
        onOther={signOut}
      />
    )
  }
  if (!user || !workspaces) return <EmptyPage />
  if (!workspace) {
    return (
      <EmptyPage
        title="No workspace yet"
        text="Make one in the browser, or ask to be invited to one."
        action="Look again"
        onAction={() => void refetch()}
        other="Sign out"
        onOther={signOut}
      />
    )
  }
  const work = {
    api,
    session,
    workspace,
    workspaces,
    userId: user.id,
    email: user.email,
    signOut,
    chooseWorkspace: (id: string) => {
      SecureStore.setItem(storageKey, id)
      setChosenId(id)
    },
  }
  return (
    <WorkContext value={work}>
      <LiveUpdates session={session} organizationId={workspace.id} />
      {children}
    </WorkContext>
  )
}

function LiveUpdates({ session, organizationId }: { session: Session; organizationId: string }) {
  useLiveUpdates({ ...session, organizationId })
  return null
}

export function useWork() {
  const work = use(WorkContext)
  if (!work) throw new Error('WorkProvider is missing')
  return work
}
