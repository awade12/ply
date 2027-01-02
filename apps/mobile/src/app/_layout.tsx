// The theme colors what shows behind a page while it's swiped away. It can't read theme.css, so the canvas color is repeated here.
import '../theme.css'
import { focusManager, QueryClientProvider } from '@tanstack/react-query'
import { DarkTheme, Stack, ThemeProvider } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useEffect, useState } from 'react'
import { AppState } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { KeyboardProvider } from 'react-native-keyboard-controller'
import { SessionProvider, useSession } from '../features/account/session.tsx'
import { defineRefresh } from '../features/widget/refresh-count.ts'
import { createQueryClient } from '../shared/data/server/query-client.ts'

void defineRefresh()

const theme = { ...DarkTheme, colors: { ...DarkTheme.colors, background: '#0b0c0d' } }

export default function RootLayout() {
  const [queryClient] = useState(createQueryClient)

  useEffect(() => {
    const appState = AppState.addEventListener('change', (state) =>
      focusManager.setFocused(state === 'active'),
    )
    return () => appState.remove()
  }, [])

  return (
    <GestureHandlerRootView className="flex-1 bg-canvas">
      <KeyboardProvider>
        <QueryClientProvider client={queryClient}>
          <SessionProvider>
            <ThemeProvider value={theme}>
              <StatusBar style="light" />
              <Screens />
            </ThemeProvider>
          </SessionProvider>
        </QueryClientProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  )
}

function Screens() {
  const { session } = useSession()
  return (
    <Stack screenOptions={{ headerShown: false, animation: 'fade' }}>
      <Stack.Protected guard={Boolean(session)}>
        <Stack.Screen name="(signed-in)" />
      </Stack.Protected>
      <Stack.Protected guard={!session}>
        <Stack.Screen name="connect" />
        <Stack.Screen name="signed-in" />
      </Stack.Protected>
    </Stack>
  )
}
