import { useQuery } from '@tanstack/react-query'
import type { Team } from '@tracker/client'
import { router, useLocalSearchParams } from 'expo-router'
import { SectionList, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { issuesQuery } from '../../shared/data/queries.ts'
import { useWork } from '../../shared/data/work.tsx'
import { PageTop, pageTopHeight } from '../../shared/page/page-top.tsx'
import { EmptyPage } from '../../shared/surface/empty-page.tsx'
import { PullToReload } from '../../shared/surface/pull-to-reload.tsx'
import { useScrollEdges } from '../../shared/surface/use-scroll-edges.ts'
import { Words } from '../../shared/text/words.tsx'
import { IssueRow } from '../issue/issue-row.tsx'
import { GroupTitle, groupIssues } from '../work/issue-groups.tsx'
import { CycleSummary } from './parts/cycle-summary.tsx'
import { PastCycles } from './parts/past-cycles.tsx'
import { StartCycle } from './parts/start-cycle.tsx'
import { useCycles } from './use-cycles.ts'

export function CycleScreen() {
  const { team: code } = useLocalSearchParams<{ team: string }>()
  const { workspace } = useWork()
  const team = workspace.teams.find((each) => each.code === code)
  if (team?.hasCycles) return <TeamCycle team={team} />
  return (
    <EmptyPage
      title="No cycles here"
      text="This team doesn’t use cycles."
      action="Go back"
      onAction={() => router.back()}
    />
  )
}

function TeamCycle({ team }: { team: Team }) {
  const { top } = useSafeAreaInsets()
  const { api } = useWork()
  const { above, follow } = useScrollEdges()
  const { data: cycles, cycle, error, refetch } = useCycles(team)
  const list = useQuery(issuesQuery(api, team.id))
  const issues = list.data ?? []
  const inCycle = cycle ? issues.filter(({ cycleId }) => cycleId === cycle.id) : []
  const problem = error ?? list.error
  const isLoaded = Boolean(cycles && list.data)
  return (
    <View className="flex-1 bg-canvas">
      <SectionList
        {...follow}
        contentContainerStyle={{ paddingTop: top + pageTopHeight }}
        contentContainerClassName="pb-24"
        sections={groupIssues(inCycle)}
        keyExtractor={({ id }) => id}
        stickySectionHeadersEnabled={false}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <PullToReload
            progressViewOffset={top + 54}
            onReload={() => Promise.all([refetch(), list.refetch()])}
          />
        }
        ListHeaderComponent={
          <>
            {problem && !isLoaded && (
              <Words className="px-6 text-[17px] leading-[26px] text-ink-soft">
                {problem.message}
              </Words>
            )}
            {isLoaded && cycle && <CycleSummary cycle={cycle} issues={issues} inCycle={inCycle} />}
            {isLoaded && !cycle && (
              <StartCycle teamId={team.id} number={(cycles?.[0]?.number ?? 0) + 1} />
            )}
          </>
        }
        renderSectionHeader={({ section: { status, data } }) => (
          <GroupTitle status={status} count={data.length} />
        )}
        renderItem={({ item }) => <IssueRow issue={item} code={team.code} />}
        ListFooterComponent={
          <PastCycles cycles={cycles?.filter(({ finishedAt }) => finishedAt) ?? []} />
        }
      />
      <PageTop title={cycle ? `Cycle ${cycle.number}` : 'Cycles'} above={above} />
    </View>
  )
}
