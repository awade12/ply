import { type ChatModel, chatModels } from '@tracker/contract'
import * as Haptics from 'expo-haptics'
import { useState } from 'react'
import { View } from 'react-native'
import { Press } from '../../../shared/button/press.tsx'
import { RoundButton } from '../../../shared/button/round-button.tsx'
import { Icon } from '../../../shared/mark/icon.tsx'
import { Field } from '../../../shared/text/field.tsx'
import { Words } from '../../../shared/text/words.tsx'
import { useChat } from '../chat/chat-provider.tsx'
import type { AskAbout } from '../open-ask.ts'
import { AddButton } from './files/add-button.tsx'
import { FileList } from './files/file-list.tsx'
import { ModelSheet } from './model-sheet.tsx'

const maxLength = 20_000

type ComposerProps = {
  model: ChatModel
  about?: AskAbout
  isFocused: boolean
  onForget: () => void
  onAsk: () => void
}

export function Composer({ model, about, isFocused, onForget, onAsk }: ComposerProps) {
  const { draft, setDraft, files, isWorking, ask, stop } = useChat()
  const [isChoosing, setIsChoosing] = useState(false)

  function send() {
    void Haptics.selectionAsync()
    ask(about?.words)
    onAsk()
  }

  return (
    <View className="rounded-[28px] bg-selected pt-3.5 pr-2 pb-2">
      <Field
        label="Ask Ply to find, write or change something"
        hint="Find, write or change something"
        autoFocus={isFocused}
        multiline
        scrollEnabled
        maxLength={maxLength}
        value={draft}
        onChangeText={setDraft}
        className="max-h-40 min-h-7 px-4.5 font-sans text-[17px] leading-6 tracking-[0px] text-ink"
      />
      {(files.files.length > 0 || files.isAdding || files.problem) && (
        <View className="pt-2">
          <FileList files={files} />
        </View>
      )}
      <View className="flex-row items-center gap-3 pl-1.5">
        <AddButton onAdd={(place) => void files.add(place)} />
        <Press
          label={`Answered by ${chatModels[model]}`}
          accessibilityHint="Chooses who answers"
          onPress={() => setIsChoosing(true)}
          className="min-h-11 flex-row items-center gap-1.5"
        >
          <Words className="text-[15px] leading-5 text-ink-muted">{chatModels[model]}</Words>
          <Icon name="switch" className="size-3.5 text-quiet" />
        </Press>
        {about ? (
          <Press
            label={`Stop asking about ${about.name}`}
            onPress={onForget}
            className="min-h-11 flex-1 flex-row items-center gap-1.5"
          >
            <Words numberOfLines={1} className="shrink text-[15px] leading-5 text-ink-soft">
              {`About ${about.name}`}
            </Words>
            <Icon name="close" className="size-3.5 text-quiet" />
          </Press>
        ) : (
          <View className="flex-1" />
        )}
        {isWorking ? (
          <RoundButton icon="close" label="Stop" onPress={stop} />
        ) : (
          <RoundButton
            icon="send"
            label="Ask"
            isMain
            isDisabled={!draft.trim() || files.isAdding}
            onPress={send}
          />
        )}
      </View>
      <ModelSheet model={model} isOpen={isChoosing} onClose={() => setIsChoosing(false)} />
    </View>
  )
}
