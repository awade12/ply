import * as Haptics from 'expo-haptics'
import { router } from 'expo-router'
import { useState } from 'react'
import { Alert, View } from 'react-native'
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Press } from '../../shared/button/press.tsx'
import { RoundButton } from '../../shared/button/round-button.tsx'
import { Icon } from '../../shared/mark/icon.tsx'
import { TeamArt } from '../../shared/mark/who/team-art.tsx'
import { AboveKeyboard } from '../../shared/surface/above-keyboard.tsx'
import { ScrollEdge } from '../../shared/surface/scroll-edge.tsx'
import { useScrollEdges } from '../../shared/surface/use-scroll-edges.ts'
import { Field } from '../../shared/text/field.tsx'
import { Words } from '../../shared/text/words.tsx'
import { WritingTools } from '../../shared/writing/editor/writing-tools.tsx'
import { addRow } from '../../shared/writing/rows/change/change-rows.ts'
import { canWrite } from '../../shared/writing/rows/row-text.ts'
import { IssueText } from '../issue/text/issue-text.tsx'
import { takeAsked } from './ask-for-issue.ts'
import { ChoiceBar, type OpenChoice } from './choices/choice-bar.tsx'
import { ChosenLine } from './choices/chosen-line.tsx'
import { useNewIssue } from './use-new-issue.ts'
import { holdPhotos } from './waiting-photos.ts'

const maxTitle = 200

export function NewIssueScreen() {
  const { top, bottom } = useSafeAreaInsets()
  const { above, follow } = useScrollEdges()
  const [open, setOpen] = useState<OpenChoice>()
  const [hasMenu, setHasMenu] = useState(false)
  const [asked] = useState(takeAsked)
  const issue = useNewIssue(asked, (issueId) => {
    asked?.onCreated?.(issueId)
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    router.back()
  })
  const { team, draft, editor, problem, change } = issue

  function startWriting() {
    const first = editor.rows.find(canWrite)
    editor.change((rows) => (first ? { rows, focus: { id: first.id, place: 0 } } : addRow(rows)))
  }

  function close() {
    if (!issue.hasWords) {
      router.back()
      return
    }
    Alert.alert('Leave without creating this?', 'What you wrote will be lost.', [
      { text: 'Keep writing', style: 'cancel' },
      { text: 'Leave', style: 'destructive', onPress: () => router.back() },
    ])
  }

  return (
    <View className="flex-1 bg-canvas">
      <View
        style={{ paddingTop: top + 4 }}
        className="flex-row items-center justify-between gap-3 px-4 pb-2"
      >
        <RoundButton icon="close" label="Close" onPress={close} />
        {team && (
          <Press
            label={`Team ${team.name}`}
            hitSlop={8}
            onPress={() => setOpen('team')}
            className="min-h-11 shrink flex-row items-center gap-2"
          >
            <TeamArt place={team.place} className="size-5.5" />
            <Words
              numberOfLines={1}
              className="shrink text-[17px] leading-5.5 font-semibold text-ink"
            >
              {team.name}
            </Words>
            <Icon name="switch" className="size-4 text-ink-muted" />
          </Press>
        )}
        <RoundButton
          icon="send"
          label="Create issue"
          isMain
          isDisabled={!issue.canCreate}
          onPress={issue.create}
        />
      </View>
      <View className="flex-1">
        <KeyboardAwareScrollView
          {...follow}
          className="flex-1"
          bottomOffset={hasMenu ? 300 : 124}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          showsVerticalScrollIndicator={false}
          contentContainerClassName="pt-5 pb-24"
        >
          <Field
            label="What needs doing?"
            autoFocus
            multiline
            scrollEnabled={false}
            maxLength={maxTitle}
            value={draft.title}
            onChangeText={(title) => change({ title })}
            submitBehavior="submit"
            enterKeyHint="next"
            onSubmitEditing={startWriting}
            className="px-6 font-title text-[28px] leading-[34px] font-semibold tracking-[-0.56px] text-ink"
          />
          <View className="pt-1">
            <IssueText editor={editor} hint="Add more, or type / for a list or picture" />
          </View>
          {problem && (
            <Words className="px-6 pt-4 text-[15px] leading-5 text-danger">{problem}</Words>
          )}
        </KeyboardAwareScrollView>
        <ScrollEdge at="top" shown={above} />
      </View>
      {!editor.cursor && (
        <AboveKeyboard>
          <View pointerEvents="none" className="h-0">
            <ScrollEdge at="bottom" />
          </View>
          <View style={{ paddingBottom: bottom + 8 }} className="bg-canvas px-6 pt-2">
            <ChosenLine draft={draft} onOpen={setOpen} />
            <ChoiceBar issue={issue} open={open} onOpen={setOpen} />
          </View>
        </AboveKeyboard>
      )}
      <WritingTools editor={editor} takePhotos={holdPhotos} onMenu={setHasMenu} />
    </View>
  )
}
