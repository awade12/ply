// How much hides above and below what's scrolled, from 0 to 1. An edge appears over the first 40 points, like on the web.
import { useRef } from 'react'
import type { LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent } from 'react-native'
import { useSharedValue } from 'react-native-reanimated'

const distance = 40
const measure = (hidden: number) => Math.min(Math.max(hidden / distance, 0), 1)

export function useScrollEdges() {
  const above = useSharedValue(0)
  const below = useSharedValue(0)
  const size = useRef({ offset: 0, content: 0, view: 0 })

  function update(change: Partial<typeof size.current>) {
    size.current = { ...size.current, ...change }
    const { offset, content, view } = size.current
    above.value = measure(offset)
    below.value = view > 0 ? measure(content - view - offset) : 0
  }

  return {
    above,
    below,
    follow: {
      scrollEventThrottle: 16,
      onScroll: ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) =>
        update({ offset: nativeEvent.contentOffset.y }),
      onContentSizeChange: (_: number, content: number) => update({ content }),
      onLayout: ({ nativeEvent }: LayoutChangeEvent) => update({ view: nativeEvent.layout.height }),
    },
  }
}
