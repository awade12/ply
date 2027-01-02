import { useQuery } from '@tanstack/react-query'
import { countSorted, findBusiest, type SortedIssue, type Team } from '@tracker/client'
import { router } from 'expo-router'
import { ScrollView, View } from 'react-native'
import { Button } from '../../shared/button/button.tsx'
import { unsortedCountsQuery } from '../../shared/data/queries.ts'
import { useWork } from '../../shared/data/work.tsx'
import { Icon } from '../../shared/mark/icon.tsx'
import { Title, Words } from '../../shared/text/words.tsx'

type AllSortedProps = { team: Team; sorted: SortedIssue[]; hasCycle: boolean }

export function AllSorted({ team, sorted, hasCycle }: AllSortedProps) {
  const { api, workspace, userId } = useWork()
  const { data: counts = [] } = useQuery(unsortedCountsQuery(api, workspace.id))
  const busiest = findBusiest(counts, team.id)
  const nextTeam = workspace.teams.find(({ id }) => id === busiest?.teamId)
  return (
    <ScrollView
      alwaysBounceVertical={false}
      showsVerticalScrollIndicator={false}
      contentContainerClassName="grow justify-center px-6 py-24"
    >
      <View className="size-12 items-center justify-center rounded-full bg-accent">
        <Icon name="check" weight={1.8} className="size-7 text-accent-ink" />
      </View>
      <Title className="pt-6 text-[34px] leading-10 tracking-[-0.8px]">
        {`${team.name} is sorted`}
      </Title>
      <Words className="pt-2 text-[17px] leading-[26px] text-ink-soft">
        Every open issue has a place. New ones that nobody has will show up here.
      </Words>
      <View className="gap-3 pt-7">
        {countSorted(sorted, userId, hasCycle).map(({ label, count, note }) => (
          <View key={label} accessible className="flex-row gap-3">
            <Words className="min-w-6 text-base leading-5.5 font-semibold text-ink">{count}</Words>
            <View className="flex-1">
              <Words className="text-base leading-5.5 font-medium text-ink">{label}</Words>
              <Words className="text-[15px] leading-5 text-ink-muted">{note}</Words>
            </View>
          </View>
        ))}
      </View>
      <Button look="main" className="mt-9" onPress={() => router.dismissTo('/')}>
        See your moves
      </Button>
      {nextTeam && busiest && (
        <Button
          look="quiet"
          className="mt-2.5"
          onPress={() =>
            router.replace({ pathname: '/sort/[team]', params: { team: nextTeam.code } })
          }
        >
          {`Sort ${nextTeam.name}, ${busiest.count} left`}
        </Button>
      )}
    </ScrollView>
  )
}
