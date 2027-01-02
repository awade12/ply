import { useQuery } from '@tanstack/react-query'
import { router } from 'expo-router'
import { TabTrigger } from 'expo-router/ui'
import { View } from 'react-native'
import Animated, { LinearTransition } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Press } from '../../shared/button/press.tsx'
import { movesQuery } from '../../shared/data/queries.ts'
import { useWork } from '../../shared/data/work.tsx'
import { Icon } from '../../shared/mark/icon.tsx'
import { PlyMark } from '../../shared/mark/ply-mark.tsx'
import { ScrollEdge } from '../../shared/surface/scroll-edge.tsx'
import { openAsk } from '../ask/open-ask.ts'
import { OfflineLine } from '../offline/offline-line.tsx'
import { usePrepareMoves } from '../offline/use-prepare-moves.ts'
import { BarPlace } from './bar-place.tsx'

const barShadow = '0 12px 32px rgba(0, 0, 0, 0.5)'

export function BottomBar() {
  const { bottom } = useSafeAreaInsets()
  const { api, workspace } = useWork()
  const { data: moves } = useQuery(movesQuery(api, workspace.id))
  usePrepareMoves()
  const needsYou = Boolean(moves && moves.yours.length + moves.mentions.length > 0)
  return (
    <>
      <ScrollEdge at="bottom" solid={40} soft={96} />
      <View
        pointerEvents="box-none"
        style={{ bottom: Math.max(bottom - 4, 16) }}
        className="absolute inset-x-0 items-center"
      >
        <OfflineLine />
        <Animated.View
          layout={LinearTransition.duration(220)}
          style={{ boxShadow: barShadow }}
          className="h-15 flex-row items-center rounded-full bg-selected px-2.5"
        >
          <TabTrigger name="index" asChild>
            <BarPlace
              label="Your move"
              hint={needsYou ? 'Something needs you' : undefined}
              renderMark={(isOpen) => (
                <PlyMark
                  className="h-6.25 w-5.25"
                  left={isOpen ? 'fill-ink' : 'fill-idle'}
                  right={needsYou ? 'fill-accent' : 'fill-quiet'}
                />
              )}
            />
          </TabTrigger>
          <TabTrigger name="work" asChild>
            <BarPlace
              label="Work"
              renderMark={(isOpen) => (
                <Icon
                  name="project"
                  weight={1.25}
                  className={`size-6.5 ${isOpen ? 'text-ink' : 'text-idle'}`}
                />
              )}
            />
          </TabTrigger>
          {!workspace.isLimited && (
            <TabTrigger name="notes" asChild>
              <BarPlace
                label="Notes"
                renderMark={(isOpen) => (
                  <Icon
                    name="document"
                    weight={1.25}
                    className={`size-6.5 ${isOpen ? 'text-ink' : 'text-idle'}`}
                  />
                )}
              />
            </TabTrigger>
          )}
          <Animated.View layout={LinearTransition.duration(220)} className="flex-row">
            <Press
              label="Ask Ply"
              onPress={() => openAsk()}
              className="h-15 items-center justify-center px-3"
            >
              <Icon name="speech" weight={1.25} className="size-6.5 text-idle" />
            </Press>
            <Press
              label="New issue"
              onPress={() => router.push('/new')}
              className="h-15 items-center justify-center px-3"
            >
              <Icon name="plus" weight={1.25} className="size-7 text-ink" />
            </Press>
          </Animated.View>
        </Animated.View>
      </View>
    </>
  )
}
