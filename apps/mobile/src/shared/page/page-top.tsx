// The back button and the name of a page, over what scrolls under it. `right` is for one more round button.
import { router } from 'expo-router'
import type { ReactNode } from 'react'
import { View } from 'react-native'
import type { SharedValue } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { RoundButton } from '../button/round-button.tsx'
import { ScrollEdge } from '../surface/scroll-edge.tsx'
import { Words } from '../text/words.tsx'

export const pageTopHeight = 74

type PageTopProps = { title: string; above: SharedValue<number>; right?: ReactNode }

export function PageTop({ title, above, right }: PageTopProps) {
  const { top } = useSafeAreaInsets()
  return (
    <>
      <ScrollEdge at="top" solid={top + 48} shown={above} />
      <View
        style={{ top: top + 4 }}
        className="absolute inset-x-4 flex-row items-center justify-between gap-3"
      >
        <RoundButton icon="back" label="Back" onPress={() => router.back()} />
        <Words
          accessibilityRole="header"
          numberOfLines={1}
          className="shrink text-[17px] leading-5.5 font-semibold text-ink"
        >
          {title}
        </Words>
        {right ?? <View className="size-11" />}
      </View>
    </>
  )
}
