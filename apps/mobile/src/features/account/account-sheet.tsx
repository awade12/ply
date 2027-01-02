import { useQueryClient } from '@tanstack/react-query'
import { Alert, View } from 'react-native'
import { Press } from '../../shared/button/press.tsx'
import { describeWaiting, listWaiting } from '../../shared/data/offline/send-later.ts'
import { useWork } from '../../shared/data/work.tsx'
import { Icon } from '../../shared/mark/icon.tsx'
import { Avatar } from '../../shared/mark/who/avatar.tsx'
import { Sheet } from '../../shared/sheet/sheet.tsx'
import { Words } from '../../shared/text/words.tsx'
import { NotifyLine } from '../notify/notify-line.tsx'

type AccountSheetProps = { isOpen: boolean; onClose: () => void }

export function AccountSheet({ isOpen, onClose }: AccountSheetProps) {
  const { workspace, workspaces, userId, email, session, chooseWorkspace, signOut } = useWork()
  const you = workspace.people.find(({ id }) => id === userId)
  const queryClient = useQueryClient()

  function askToSignOut() {
    const { length } = listWaiting(queryClient)
    if (length === 0) return signOut()
    Alert.alert(
      'Sign out without sending?',
      `${describeWaiting(length)} waiting for a connection will be lost.`,
      [
        { text: 'Stay signed in', style: 'cancel' },
        { text: 'Sign out', style: 'destructive', onPress: signOut },
      ],
    )
  }

  return (
    <Sheet
      title={
        <View className="flex-row items-center gap-3.5">
          <Avatar person={you} size="large" />
          <View className="flex-1">
            <Words numberOfLines={1} className="text-[18px] leading-6 font-semibold text-ink">
              {you?.name}
            </Words>
            <Words numberOfLines={1} className="text-[15px] leading-5 text-ink-muted">
              {email}
            </Words>
          </View>
        </View>
      }
      isOpen={isOpen}
      onClose={onClose}
    >
      {workspaces.length > 1 &&
        workspaces.map(({ id, name }) => (
          <Press
            key={id}
            label={name}
            accessibilityState={{ selected: id === workspace.id }}
            onPress={() => {
              chooseWorkspace(id)
              onClose()
            }}
            className="min-h-13 flex-row items-center gap-3 px-6"
          >
            <Words numberOfLines={1} className="flex-1 text-[17px] leading-6 font-medium text-ink">
              {name}
            </Words>
            {id === workspace.id && <Icon name="check" />}
          </Press>
        ))}
      <NotifyLine />
      <Press label="Sign out" onPress={askToSignOut} className="min-h-13 justify-center px-6">
        <Words className="text-[17px] leading-6 font-medium text-ink">Sign out</Words>
        <Words numberOfLines={1} className="text-sm leading-5 text-ink-muted">
          {session.address.replace(/^https?:\/\//, '')}
        </Words>
      </Press>
    </Sheet>
  )
}
