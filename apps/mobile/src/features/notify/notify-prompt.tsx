import * as SecureStore from 'expo-secure-store'
import { useState } from 'react'
import { View } from 'react-native'
import Animated, { FadeOut } from 'react-native-reanimated'
import { Press } from '../../shared/button/press.tsx'
import { Words } from '../../shared/text/words.tsx'
import { useNotifications } from './use-notifications.ts'

const storageKey = 'notification-answer'

export function NotifyPrompt() {
  const { permission, turnOn } = useNotifications()
  const [hasAnswer, setHasAnswer] = useState(() => SecureStore.getItem(storageKey) !== null)
  if (permission !== 'not-asked' || hasAnswer) return null

  function dismiss() {
    SecureStore.setItem(storageKey, 'no')
    setHasAnswer(true)
  }

  return (
    <Animated.View exiting={FadeOut} className="px-6 pt-9">
      <Words className="text-base leading-6 text-ink-soft">
        Hear about your next move when Ply is closed?
      </Words>
      <View className="flex-row gap-6">
        <Press label="Turn on notifications" onPress={turnOn} className="min-h-11 justify-center">
          <Words className="text-base leading-6 font-semibold text-ink">
            Turn on notifications
          </Words>
        </Press>
        <Press label="Not now" onPress={dismiss} className="min-h-11 justify-center">
          <Words className="text-base leading-6 font-medium text-ink-muted">Not now</Words>
        </Press>
      </View>
    </Animated.View>
  )
}
