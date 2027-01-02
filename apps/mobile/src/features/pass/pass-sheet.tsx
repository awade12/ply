import { type Issue, listHolders, type Person, shortenName } from '@tracker/client'
import * as Haptics from 'expo-haptics'
import { useState } from 'react'
import { ScrollView, View } from 'react-native'
import { Button } from '../../shared/button/button.tsx'
import { Press } from '../../shared/button/press.tsx'
import { useChangeIssue } from '../../shared/data/use-change-issue.ts'
import { useWork } from '../../shared/data/work.tsx'
import { Avatar } from '../../shared/mark/who/avatar.tsx'
import { Sheet } from '../../shared/sheet/sheet.tsx'
import { Field } from '../../shared/text/field.tsx'
import { Words } from '../../shared/text/words.tsx'

const maxWords = 500

type PassSheetProps = { issue?: Issue; onClose: () => void }

export function PassSheet({ issue, onClose }: PassSheetProps) {
  return (
    <Sheet title="Who's next?" isOpen={Boolean(issue)} onClose={onClose}>
      {issue && <PassForm key={issue.id} issue={issue} onClose={onClose} />}
    </Sheet>
  )
}

function PassForm({ issue, onClose }: { issue: Issue; onClose: () => void }) {
  const { workspace, userId } = useWork()
  const change = useChangeIssue()
  const people = listHolders(workspace.people, [issue.teamId]).filter(
    ({ id }) => id !== userId && id !== issue.holderId,
  )
  const [holderId, setHolderId] = useState(people[0]?.id ?? null)
  const [nextStep, setNextStep] = useState('')
  const holder = people.find(({ id }) => id === holderId)

  function pass() {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    change.mutate({ issueId: issue.id, change: { holderId, nextStep } })
    onClose()
  }

  if (!holder) {
    return (
      <View className="px-6 pb-4">
        <Words className="text-[17px] leading-[26px] text-ink-soft">
          There's no one else to pass this to yet.
        </Words>
      </View>
    )
  }

  return (
    <>
      <ScrollView
        horizontal
        keyboardShouldPersistTaps="always"
        showsHorizontalScrollIndicator={false}
        contentContainerClassName="gap-3.5 px-6 pt-3"
        className="grow-0"
      >
        {people.map((person) => (
          <PersonChoice
            key={person.id}
            person={person}
            isChosen={person.id === holderId}
            onChoose={() => {
              void Haptics.selectionAsync()
              setHolderId(person.id)
            }}
          />
        ))}
      </ScrollView>
      <Words className="px-6 pt-6 text-sm leading-5 text-ink-muted">
        What does {shortenName(holder)} need to do?
      </Words>
      <Field
        label={`What does ${shortenName(holder)} need to do?`}
        hint="Say it in a few words"
        autoFocus
        multiline
        scrollEnabled
        maxLength={maxWords}
        value={nextStep}
        onChangeText={setNextStep}
        className="mt-1.5 max-h-33 min-h-13 px-6 font-sans text-[18px] leading-[26px] tracking-[0px] text-ink"
      />
      <Button look="main" className="mx-5 mt-3 min-h-13" onPress={pass}>
        {`Pass to ${shortenName(holder)}`}
      </Button>
    </>
  )
}

type PersonChoiceProps = { person: Person; isChosen: boolean; onChoose: () => void }

function PersonChoice({ person, isChosen, onChoose }: PersonChoiceProps) {
  return (
    <Press
      label={person.name}
      accessibilityState={{ selected: isChosen }}
      onPress={onChoose}
      className="w-15.5 items-center gap-2"
    >
      <View
        className={`size-15.5 items-center justify-center border-[2.5px] ${person.isAgent ? 'rounded-[18px]' : 'rounded-full'} ${isChosen ? 'border-accent' : 'border-transparent'}`}
      >
        <Avatar person={person} size="large" />
      </View>
      <Words
        numberOfLines={2}
        maxFontSizeMultiplier={1.2}
        className={`text-center text-sm leading-[18px] font-medium ${isChosen ? 'text-ink' : 'text-ink-soft'}`}
      >
        {shortenName(person)}
      </Words>
    </Press>
  )
}
