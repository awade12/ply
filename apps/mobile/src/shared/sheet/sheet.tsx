// Slides up from the bottom, above the keyboard. It goes away with the x, a pull down, or a touch on the page behind.
// Drawing it costs a phone a few frames. So it moves only once that's done, starts gently, and travels just its own height.
// What it holds stays drawn while it leaves, and the keyboard leaves with it.
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { Keyboard, Modal, Pressable, useWindowDimensions, View } from 'react-native'
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler'
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { scheduleOnRN } from 'react-native-worklets'
import { Press } from '../button/press.tsx'
import { Icon } from '../mark/icon.tsx'
import { AboveKeyboard } from '../surface/above-keyboard.tsx'
import { Title } from '../text/words.tsx'

const arrive = { duration: 520, dampingRatio: 1 }
const leaveMilliseconds = 320
const leaveCurve = Easing.bezier(0.4, 0, 0.2, 1)
const flingCurve = Easing.out(Easing.quad)
const flingSteepness = 2
const letGoAfter = 110
const letGoSpeed = 700

type SheetProps = {
  title: ReactNode
  isOpen: boolean
  onClose: () => void
  onGone?: () => void
  children: ReactNode
}

export function Sheet({ title, isOpen, onClose, onGone, children }: SheetProps) {
  const { height } = useWindowDimensions()
  const { bottom } = useSafeAreaInsets()
  const [isDrawn, setIsDrawn] = useState(isOpen)
  const kept = useRef({ title, children })
  const hasArrived = useRef(false)
  const isWanted = useRef(isOpen)
  const tall = useSharedValue(height)
  const y = useSharedValue(height)
  const speed = useSharedValue(0)
  isWanted.current = isOpen
  if (isOpen) kept.current = { title, children }
  if (isOpen && !isDrawn) setIsDrawn(true)

  useEffect(() => {
    function finish() {
      hasArrived.current = false
      setIsDrawn(false)
    }

    if (isOpen) {
      if (hasArrived.current) y.value = withSpring(0, arrive)
      return
    }
    if (!hasArrived.current) {
      finish()
      return
    }
    Keyboard.dismiss()
    const rest = Math.max(tall.value - y.value, 0)
    const isFlung = speed.value > letGoSpeed
    const duration = isFlung ? (rest / speed.value) * flingSteepness * 1000 : leaveMilliseconds
    const easing = isFlung ? flingCurve : leaveCurve
    speed.value = 0
    y.value = withTiming(tall.value, { duration, easing }, (hasLeft) => {
      if (hasLeft) scheduleOnRN(finish)
    })
  }, [isOpen, tall, y, speed])

  function measure(measured: number) {
    tall.value = measured
    if (hasArrived.current) return
    hasArrived.current = true
    y.value = measured
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (isWanted.current) y.value = withSpring(0, arrive)
      }),
    )
  }

  const pull = Gesture.Pan()
    .activeOffsetY(8)
    .failOffsetY(-8)
    .onChange(({ translationY }) => {
      y.value = Math.max(0, translationY)
    })
    .onEnd(({ translationY, velocityY }) => {
      if (translationY > letGoAfter || velocityY > letGoSpeed) {
        speed.value = Math.max(velocityY, 0)
        scheduleOnRN(onClose)
      } else y.value = withSpring(0, { ...arrive, velocity: velocityY })
    })

  const dim = useAnimatedStyle(() => ({
    opacity: interpolate(y.value, [0, tall.value], [1, 0], Extrapolation.CLAMP),
  }))
  const slide = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }))
  const shown = isOpen ? { title, children } : kept.current

  return (
    <Modal
      transparent
      visible={isDrawn}
      animationType="none"
      onRequestClose={onClose}
      onDismiss={onGone}
    >
      <GestureHandlerRootView className="flex-1 justify-end">
        <Animated.View style={dim} className="absolute inset-0 bg-black/65">
          <Pressable accessible={false} onPress={onClose} className="flex-1" />
        </Animated.View>
        <AboveKeyboard>
          <GestureDetector gesture={pull}>
            <Animated.View
              accessibilityViewIsModal
              onAccessibilityEscape={onClose}
              onLayout={({ nativeEvent }) => measure(nativeEvent.layout.height)}
              style={[slide, { paddingBottom: bottom + 14 }]}
              className="rounded-t-[36px] bg-raised"
            >
              <View className="absolute inset-x-0 -bottom-150 h-160 bg-raised" />
              <View className="flex-row items-center gap-4 pt-5 pr-5 pb-2 pl-6">
                <View className="flex-1">
                  {typeof shown.title === 'string' ? (
                    <Title className="text-[25px] leading-[31px] tracking-[-0.4px]">
                      {shown.title}
                    </Title>
                  ) : (
                    shown.title
                  )}
                </View>
                <Press
                  label="Close"
                  hitSlop={10}
                  onPress={onClose}
                  className="size-9 items-center justify-center self-start rounded-full bg-press"
                >
                  <Icon name="close" weight={1.5} className="size-5 text-ink-soft" />
                </Press>
              </View>
              {shown.children}
            </Animated.View>
          </GestureDetector>
        </AboveKeyboard>
      </GestureHandlerRootView>
    </Modal>
  )
}
