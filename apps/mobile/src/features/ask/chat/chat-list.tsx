import { groupEntries } from '@tracker/client'
import type { AssistantChat } from '@tracker/contract'
import { View } from 'react-native'
import Animated, { FadeIn, FadeInDown, FadeOut } from 'react-native-reanimated'
import { PlyMark } from '../../../shared/mark/ply-mark.tsx'
import { Words } from '../../../shared/text/words.tsx'
import { Markdown } from '../../../shared/writing/markdown.tsx'
import { useChat } from './chat-provider.tsx'
import { ChatSteps } from './chat-steps.tsx'

const arrive = FadeInDown.duration(260).withInitialValues({ transform: [{ translateY: 12 }] })

function AskedWords({ text, files }: { text: string; files: string[] }) {
  return (
    <View className="max-w-[85%] self-end rounded-[22px] bg-selected px-4 py-2.5">
      <Words selectable className="text-[17px] leading-6 text-ink">
        {text}
      </Words>
      {files.length > 0 && (
        <Words className="pt-1 text-[15px] leading-5 text-ink-muted">{files.join(', ')}</Words>
      )}
    </View>
  )
}

export function ChatList({ chat }: { chat: AssistantChat }) {
  const { asked, writing, isWorking } = useChat()
  return (
    <>
      {groupEntries(chat.entries, asked, writing).map((group) => (
        <Animated.View key={`${group.kind}-${group.key}`} entering={arrive}>
          {group.kind === 'ask' && <AskedWords text={group.text} files={group.files} />}
          {group.kind === 'reply' && (
            <Markdown text={group.text} tone="text-[17px] leading-[26px] text-ink" />
          )}
          {group.kind === 'steps' && <ChatSteps steps={group.steps} />}
        </Animated.View>
      ))}
      {isWorking && !writing && (
        <Animated.View
          entering={FadeIn.delay(250).duration(200)}
          exiting={FadeOut.duration(140)}
          accessibilityLiveRegion="polite"
          className="flex-row items-center gap-2.5"
        >
          <PlyMark className="h-4 w-3.5" />
          <Words className="text-[15px] leading-5.5 text-ink-muted">Working on it</Words>
        </Animated.View>
      )}
    </>
  )
}
