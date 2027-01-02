import { useQuery } from '@tanstack/react-query'
import { describeCount, describePasser, describeRest, type Issue } from '@tracker/client'
import { useState } from 'react'
import { ScrollView, View } from 'react-native'
import Animated, { FadeOut, LinearTransition } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Press } from '../../shared/button/press.tsx'
import { movesQuery } from '../../shared/data/queries.ts'
import { useWork } from '../../shared/data/work.tsx'
import { Avatar } from '../../shared/mark/who/avatar.tsx'
import { EmptyPage } from '../../shared/surface/empty-page.tsx'
import { PullToReload } from '../../shared/surface/pull-to-reload.tsx'
import { ScrollEdge } from '../../shared/surface/scroll-edge.tsx'
import { useScrollEdges } from '../../shared/surface/use-scroll-edges.ts'
import { Title, Words } from '../../shared/text/words.tsx'
import { AccountSheet } from '../account/account-sheet.tsx'
import { openIssue } from '../issue/open-issue.ts'
import { NotifyPrompt } from '../notify/notify-prompt.tsx'
import { PassSheet } from '../pass/pass-sheet.tsx'
import { SwipeToPass } from '../pass/swipe-to-pass.tsx'
import { AllClear } from './all-clear.tsx'
import { FirstMove } from './first-move.tsx'
import { IssueLine } from './issue-line.tsx'
import { MoveSections } from './move-sections.tsx'

export function YourMoveScreen() {
  const { top } = useSafeAreaInsets()
  const { api, workspace, userId } = useWork()
  const { data: moves, error, refetch } = useQuery(movesQuery(api, workspace.id))
  const { above, follow } = useScrollEdges()
  const [passing, setPassing] = useState<Issue>()
  const [isAccountOpen, setIsAccountOpen] = useState(false)
  const you = workspace.people.find(({ id }) => id === userId)

  if (!moves) {
    return error ? (
      <EmptyPage
        title="Can't load your moves"
        text={error.message}
        action="Try again"
        onAction={() => void refetch()}
      />
    ) : (
      <EmptyPage />
    )
  }

  const [first, ...rest] = moves.yours
  return (
    <View className="flex-1 bg-canvas">
      <ScrollView
        {...follow}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: top + 12 }}
        contentContainerClassName="pb-40"
        refreshControl={<PullToReload onReload={refetch} />}
      >
        <View className="flex-row items-start gap-4 px-6">
          <View className="flex-1">
            {first && (
              <>
                <Title
                  adjustsFontSizeToFit
                  numberOfLines={1}
                  className="text-[34px] leading-10 tracking-[-0.85px]"
                >
                  {describeCount(moves.yours.length)}
                </Title>
                <Words className="pt-1.5 text-base leading-6 text-ink-soft">
                  {describeRest(moves.yours.length)}
                </Words>
              </>
            )}
          </View>
          <Press
            label={`Your account, ${you?.name}`}
            hitSlop={10}
            onPress={() => setIsAccountOpen(true)}
            className="pt-1"
          >
            <Avatar person={you} />
          </Press>
        </View>
        {first ? (
          <View className="pt-6">
            {[first, ...rest].map((move) => {
              const { issue, teamCode } = move
              const passer = workspace.people.find(({ id }) => id === issue.passerId)
              const pass = () => setPassing(issue)
              return (
                <Animated.View key={issue.id} layout={LinearTransition} exiting={FadeOut}>
                  <SwipeToPass onPass={pass}>
                    {move === first ? (
                      <FirstMove move={move} onPass={pass} />
                    ) : (
                      <IssueLine
                        person={passer ?? you}
                        title={issue.title}
                        note={describePasser(passer, userId)}
                        onPress={() => openIssue(teamCode, issue.number)}
                        onPass={pass}
                      />
                    )}
                  </SwipeToPass>
                </Animated.View>
              )
            })}
          </View>
        ) : (
          <AllClear />
        )}
        <NotifyPrompt />
        <MoveSections moves={moves} />
      </ScrollView>
      <ScrollEdge at="top" solid={top - 8} shown={above} />
      <PassSheet issue={passing} onClose={() => setPassing(undefined)} />
      <AccountSheet isOpen={isAccountOpen} onClose={() => setIsAccountOpen(false)} />
    </View>
  )
}
