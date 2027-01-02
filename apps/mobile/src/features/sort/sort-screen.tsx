import type { Team } from '@tracker/client'
import { router, useLocalSearchParams } from 'expo-router'
import { View } from 'react-native'
import Animated, { FadeInDown, FadeOut } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Press } from '../../shared/button/press.tsx'
import { useWork } from '../../shared/data/work.tsx'
import { PageTop } from '../../shared/page/page-top.tsx'
import { EmptyPage } from '../../shared/surface/empty-page.tsx'
import { useScrollEdges } from '../../shared/surface/use-scroll-edges.ts'
import { Words } from '../../shared/text/words.tsx'
import { useCycles } from '../cycle/use-cycles.ts'
import { AllSorted } from './all-sorted.tsx'
import { IssueToSort } from './issue-to-sort.tsx'
import { useSorting } from './use-sorting.ts'

const arrive = FadeInDown.duration(220).withInitialValues({
  opacity: 0,
  transform: [{ translateY: 18 }],
})

export function SortScreen() {
  const { team: code } = useLocalSearchParams<{ team: string }>()
  const team = useWork().workspace.teams.find((each) => each.code === code)
  if (team?.hasSort) return <TeamSort key={team.id} team={team} />
  return (
    <EmptyPage
      title="Nothing to sort here"
      text="This team doesn’t use Sort."
      action="Go back"
      onAction={() => router.back()}
    />
  )
}

function TeamSort({ team }: { team: Team }) {
  const { bottom } = useSafeAreaInsets()
  const edges = useScrollEdges()
  const sorting = useSorting(team.id)
  const { current, next, sorted, left, error, problem, canUndo, isLoaded } = sorting
  const hasCycle = Boolean(useCycles(team).cycle)

  if (problem) {
    return (
      <EmptyPage
        title="Can't load Sort"
        text={problem.message}
        action="Go back"
        onAction={() => router.back()}
      />
    )
  }
  if (!isLoaded) return <EmptyPage />
  return (
    <View className="flex-1 bg-canvas">
      <Animated.View
        key={current?.id ?? 'sorted'}
        entering={arrive}
        exiting={FadeOut.duration(90)}
        className="flex-1"
      >
        {current ? (
          <IssueToSort
            issue={current}
            team={team}
            hasCycle={hasCycle}
            edges={edges}
            onAnswer={(choice) => sorting.answer(current, choice)}
          />
        ) : (
          <AllSorted team={team} sorted={sorted} hasCycle={hasCycle} />
        )}
      </Animated.View>
      <View
        style={{ paddingBottom: bottom + 4 }}
        className="min-h-12 flex-row items-center gap-5 px-6 pt-1.5"
      >
        <Words
          numberOfLines={error ? 3 : 1}
          className={`flex-1 text-[15px] leading-5 ${error ? 'text-danger' : 'text-ink-muted'}`}
        >
          {error?.message ?? (next ? `Next: ${next.title}` : '')}
        </Words>
        {sorted.length > 0 && <Action label="Undo" isDisabled={!canUndo} onPress={sorting.undo} />}
        {next && <Action label="Skip" onPress={sorting.skip} />}
      </View>
      <PageTop title={left > 0 ? `${left} left` : ''} above={edges.above} />
    </View>
  )
}

type ActionProps = { label: string; isDisabled?: boolean; onPress: () => void }

function Action({ label, isDisabled, onPress }: ActionProps) {
  return (
    <Press
      label={label}
      hitSlop={8}
      disabled={isDisabled}
      onPress={onPress}
      className="min-h-11 justify-center disabled:opacity-40"
    >
      <Words className="text-base leading-5.5 font-medium text-ink">{label}</Words>
    </Press>
  )
}
