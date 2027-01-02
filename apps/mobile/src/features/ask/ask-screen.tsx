import { useQuery } from '@tanstack/react-query'
import { router, useLocalSearchParams } from 'expo-router'
import { useRef, useState } from 'react'
import { Keyboard, type ScrollViewInstance, View } from 'react-native'
import { KeyboardChatScrollView } from 'react-native-keyboard-controller'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Button } from '../../shared/button/button.tsx'
import { RoundButton } from '../../shared/button/round-button.tsx'
import { assistantQuery, chatQuery } from '../../shared/data/queries.ts'
import { useWork } from '../../shared/data/work.tsx'
import { AboveKeyboard } from '../../shared/surface/above-keyboard.tsx'
import { ScrollEdge } from '../../shared/surface/scroll-edge.tsx'
import { Words } from '../../shared/text/words.tsx'
import { ChatList } from './chat/chat-list.tsx'
import { useChat } from './chat/chat-provider.tsx'
import { QuestionList } from './chat/question-list.tsx'
import { ConnectFirst, EmptyChat } from './empty-chat.tsx'
import type { AskAbout } from './open-ask.ts'
import { Composer } from './write/composer.tsx'

export function AskScreen() {
  const { top, bottom } = useSafeAreaInsets()
  const { name, words } = useLocalSearchParams<Partial<AskAbout>>()
  const { api, workspace } = useWork()
  const { data: settings, error } = useQuery(assistantQuery(api, workspace.id))
  const { data: chat, error: chatError } = useQuery(chatQuery(api, workspace.id))
  const { asked, problem, isWorking, takeTurn, startOver } = useChat()
  const [isForgotten, setIsForgotten] = useState(false)
  const [composerHeight, setComposerHeight] = useState(0)
  const list = useRef<ScrollViewInstance>(null)
  const isFollowing = useRef(true)
  const isEmpty = chat?.entries.length === 0 && !asked
  const about = name && words && !isForgotten ? { name, words } : undefined
  const trouble = problem ?? error?.message ?? chatError?.message

  return (
    <View className="flex-1 bg-canvas">
      <KeyboardChatScrollView
        ref={list}
        offset={bottom}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        showsVerticalScrollIndicator={false}
        onEndVisible={(isAtEnd) => {
          isFollowing.current = isAtEnd
        }}
        onContentSizeChange={() => {
          if (isFollowing.current) list.current?.scrollToEnd()
        }}
        contentContainerStyle={{ paddingTop: top + 92, paddingBottom: composerHeight + 28 }}
      >
        <View className="gap-5 px-6">
          {settings && !settings.isReady && <ConnectFirst />}
          {settings?.isReady && isEmpty && <EmptyChat />}
          {chat && <ChatList chat={chat} />}
          {chat && !isWorking && chat.questions.length > 0 && (
            <QuestionList
              key={chat.questions.map(({ id }) => id).join()}
              questions={chat.questions}
              onAnswer={(answers) => void takeTurn({ kind: 'answer', answers })}
            />
          )}
          {trouble && <Words className="text-base leading-6 text-danger">{trouble}</Words>}
          {chat?.isUnfinished && !isWorking && (
            <Button look="quiet" onPress={() => void takeTurn({ kind: 'again' })}>
              {problem ? 'Try again' : 'Continue'}
            </Button>
          )}
        </View>
      </KeyboardChatScrollView>
      <ScrollEdge at="top" solid={top + 48} />
      <View
        style={{ top: top + 4 }}
        className="absolute inset-x-4 flex-row items-center justify-between"
      >
        <RoundButton icon="back" label="Back" onPress={() => router.back()} />
        <Words
          accessibilityRole="header"
          className="text-[17px] leading-5.5 font-semibold text-ink"
        >
          Ask Ply
        </Words>
        {isEmpty || !chat ? (
          <View className="size-11" />
        ) : (
          <RoundButton icon="plus" label="New chat" onPress={() => void startOver()} />
        )}
      </View>
      {settings?.isReady && chat && (
        <View pointerEvents="box-none" className="absolute inset-x-0 bottom-0">
          <AboveKeyboard>
            <View
              onLayout={({ nativeEvent }) => setComposerHeight(nativeEvent.layout.height)}
              style={{ paddingBottom: bottom + 6 }}
              className="px-3"
            >
              <ScrollEdge at="bottom" solid={composerHeight - 24} soft={56} />
              <Composer
                model={settings.model}
                about={about}
                isFocused={isEmpty}
                onForget={() => setIsForgotten(true)}
                onAsk={() => {
                  isFollowing.current = true
                  Keyboard.dismiss()
                }}
              />
            </View>
          </AboveKeyboard>
        </View>
      )}
    </View>
  )
}
