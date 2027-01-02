import { Stack } from 'expo-router'
import { useSession } from '../../features/account/session.tsx'
import { ChatProvider } from '../../features/ask/chat/chat-provider.tsx'
import { NoteSavers } from '../../features/notes/note-savers.tsx'
import { Notifications } from '../../features/notify/notifications.tsx'
import { WaitingChanges } from '../../features/offline/waiting-changes.tsx'
import { SharedThings } from '../../features/share/shared-things.tsx'
import { WidgetCount } from '../../features/widget/widget-count.tsx'
import { WorkProvider } from '../../shared/data/work.tsx'

export default function SignedInLayout() {
  const { session } = useSession()
  if (!session) return null
  return (
    <WorkProvider session={session}>
      <WaitingChanges />
      <WidgetCount />
      <SharedThings />
      <Notifications />
      <NoteSavers>
        <ChatProvider>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="issue/[team]/[number]/index" />
            <Stack.Screen name="note/[id]/index" />
            <Stack.Screen name="ask" />
            <Stack.Screen name="new" options={{ presentation: 'fullScreenModal' }} />
          </Stack>
        </ChatProvider>
      </NoteSavers>
    </WorkProvider>
  )
}
