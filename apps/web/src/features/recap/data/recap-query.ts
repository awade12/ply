import { keepPreviousData, queryOptions } from '@tanstack/react-query'
import { readJson } from '@tracker/client'
import { api } from '../../../shared/api/client.ts'
import { chooseLastShown } from './weeks.ts'

const loadRecap = (teamId: string, week: string) =>
  readJson(
    api.teams[':teamId'].recap.$get({
      param: { teamId },
      query: {
        week,
        until: chooseLastShown(week),
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      },
    }),
  )

export type Recap = Awaited<ReturnType<typeof loadRecap>>
export type RecapWeek = Recap['weeks'][number]

export const recapQuery = (teamId: string, week: string) =>
  queryOptions({
    queryKey: ['recap', teamId, week],
    queryFn: () => loadRecap(teamId, week),
    placeholderData: keepPreviousData,
  })
