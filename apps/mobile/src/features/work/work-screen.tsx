import { useQuery } from '@tanstack/react-query'
import type { Issue } from '@tracker/client'
import { useMemo, useState } from 'react'
import { SectionList, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useLastTeam } from '../../shared/data/last-team.ts'
import { issuesQuery } from '../../shared/data/queries.ts'
import { useWork } from '../../shared/data/work.tsx'
import { EmptyPage } from '../../shared/surface/empty-page.tsx'
import { PullToReload } from '../../shared/surface/pull-to-reload.tsx'
import { ScrollEdge } from '../../shared/surface/scroll-edge.tsx'
import { useScrollEdges } from '../../shared/surface/use-scroll-edges.ts'
import { Words } from '../../shared/text/words.tsx'
import { IssueRow } from '../issue/issue-row.tsx'
import { GroupTitle, groupIssues } from './issue-groups.tsx'
import { TeamLight } from './team-light.tsx'
import { WorkPlaces } from './work-places.tsx'
import { WorkTop } from './work-top.tsx'

const topHeight = 68

function findIssues(issues: Issue[], search: string) {
  const wanted = search.trim().toLowerCase()
  return issues.filter(
    ({ title, number }) => title.toLowerCase().includes(wanted) || String(number) === wanted,
  )
}

export function WorkScreen() {
  const { top } = useSafeAreaInsets()
  const { api, workspace } = useWork()
  const { team, chooseTeam } = useLastTeam()
  const { above, follow } = useScrollEdges()
  const [search, setSearch] = useState('')
  const {
    data: issues,
    error,
    refetch,
  } = useQuery({ ...issuesQuery(api, team?.id ?? ''), enabled: Boolean(team) })
  const groups = useMemo(() => groupIssues(findIssues(issues ?? [], search)), [issues, search])

  if (!team) return <EmptyPage title="No team yet" text="Make a team in the browser first." />

  const emptyText = search.trim() ? `Nothing called “${search.trim()}”` : 'Nothing here yet'
  return (
    <View className="flex-1 bg-canvas">
      <TeamLight place={team.place} scrolled={above} />
      <SectionList
        {...follow}
        className="flex-1"
        contentContainerStyle={{ paddingTop: top + topHeight }}
        contentContainerClassName="pb-40"
        sections={groups}
        keyExtractor={({ id }) => id}
        stickySectionHeadersEnabled={false}
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        refreshControl={<PullToReload progressViewOffset={top + topHeight} onReload={refetch} />}
        ListHeaderComponent={search.trim() ? undefined : <WorkPlaces team={team} />}
        renderSectionHeader={({ section: { status, data } }) => (
          <GroupTitle status={status} count={data.length} />
        )}
        renderItem={({ item }) => <IssueRow issue={item} code={team.code} />}
        ListEmptyComponent={
          issues || error ? (
            <Words className="px-6 pt-8 text-[17px] leading-[26px] text-ink-soft">
              {error?.message ?? emptyText}
            </Words>
          ) : undefined
        }
      />
      <ScrollEdge at="top" solid={top + topHeight - 12} shown={above} />
      <View style={{ top: top + 12 }} className="absolute inset-x-0">
        <WorkTop
          team={team}
          teams={workspace.teams}
          search={search}
          onSearch={setSearch}
          onChooseTeam={(id) => {
            setSearch('')
            chooseTeam(id)
          }}
        />
      </View>
    </View>
  )
}
