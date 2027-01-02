import type { Cycle, Issue } from '@tracker/client'
import * as Haptics from 'expo-haptics'
import { useState } from 'react'
import { FlatList, useWindowDimensions, View } from 'react-native'
import { Press } from '../../../shared/button/press.tsx'
import { useChangeIssue } from '../../../shared/data/use-change-issue.ts'
import { Icon } from '../../../shared/mark/icon.tsx'
import { StatusMark } from '../../../shared/mark/issue-marks.tsx'
import { Sheet } from '../../../shared/sheet/sheet.tsx'
import { Field } from '../../../shared/text/field.tsx'
import { Words } from '../../../shared/text/words.tsx'

type AddIssuesSheetProps = {
  cycle: Cycle
  issues: Issue[]
  isOpen: boolean
  onClose: () => void
}

export function AddIssuesSheet({ cycle, issues, isOpen, onClose }: AddIssuesSheetProps) {
  const { height } = useWindowDimensions()
  const [words, setWords] = useState('')
  const change = useChangeIssue()
  const wanted = words.trim().toLowerCase()
  const shown = issues.filter(
    ({ status, title }) => status !== 'done' && title.toLowerCase().includes(wanted),
  )
  return (
    <Sheet title={`Add to cycle ${cycle.number}`} isOpen={isOpen} onClose={onClose}>
      <View className="flex-row items-center gap-3 px-6 pb-1">
        <Icon name="search" className="size-5 text-ink-muted" />
        <Field
          label="Find an issue"
          value={words}
          onChangeText={setWords}
          autoCorrect={false}
          enterKeyHint="search"
          className="h-12 flex-1 font-sans text-[17px] leading-5.5 tracking-[0px] text-ink"
        />
      </View>
      <FlatList
        data={shown}
        keyExtractor={({ id }) => id}
        style={{ height: height * 0.45 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          <Words className="px-6 py-4 text-base leading-6 text-ink-soft">
            No open issues to add.
          </Words>
        }
        renderItem={({ item: { id, title, status, cycleId } }) => {
          const isAdded = cycleId === cycle.id
          return (
            <Press
              label={title}
              accessibilityState={{ selected: isAdded }}
              onPress={() => {
                void Haptics.selectionAsync()
                change.mutate({ issueId: id, change: { cycleId: isAdded ? null : cycle.id } })
              }}
              className="min-h-13 flex-row items-center gap-3 px-6 py-2"
            >
              <StatusMark status={status} />
              <Words
                numberOfLines={2}
                className="flex-1 text-base leading-5.5 font-medium text-ink"
              >
                {title}
              </Words>
              <Icon
                name={isAdded ? 'check' : 'plus'}
                className={`size-5.5 ${isAdded ? 'text-ink' : 'text-quiet'}`}
              />
            </Press>
          )
        }}
      />
    </Sheet>
  )
}
