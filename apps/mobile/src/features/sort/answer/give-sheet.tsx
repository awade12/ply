// The answer waits until the sheet is gone, because the next issue takes this one's place right away.
import { useQuery } from '@tanstack/react-query'
import { describeHolding, type Gift, listReceivers, shortenName } from '@tracker/client'
import { useState } from 'react'
import { View } from 'react-native'
import { Press } from '../../../shared/button/press.tsx'
import { holdingQuery } from '../../../shared/data/queries.ts'
import { useWork } from '../../../shared/data/work.tsx'
import { Icon } from '../../../shared/mark/icon.tsx'
import { Avatar } from '../../../shared/mark/who/avatar.tsx'
import { ChoiceSheet } from '../../../shared/sheet/choice-sheet.tsx'
import { Words } from '../../../shared/text/words.tsx'

type GiveSheetProps = {
  teamId: string
  suggested?: Gift
  hasCycle: boolean
  isOpen: boolean
  onGive: (gift: Gift) => void
  onClose: () => void
}

export function GiveSheet(props: GiveSheetProps) {
  const { teamId, suggested, hasCycle, isOpen, onGive, onClose } = props
  const { api, workspace, userId } = useWork()
  const { data: holding } = useQuery(holdingQuery(api, workspace.id))
  const [holderId, setHolderId] = useState<string>()
  const [isInCycle, setIsInCycle] = useState(suggested?.isInCycle ?? false)
  const choices = listReceivers(workspace.people, teamId, suggested?.holderId).map((person) => {
    const held = describeHolding(holding, person.id)
    return {
      value: person.id,
      label: person.id === userId ? 'You' : shortenName(person),
      hint: person.id === suggested?.holderId ? `${held}, suggested` : held,
      mark: <Avatar person={person} size="small" />,
    }
  })
  return (
    <ChoiceSheet
      title="Who has the move?"
      isOpen={isOpen}
      choices={choices}
      selected={holderId ? [holderId] : []}
      onChoose={(id) => {
        setHolderId(id)
        onClose()
      }}
      onClose={onClose}
      onGone={() => holderId && onGive({ holderId, isInCycle: hasCycle && isInCycle })}
    >
      {hasCycle && (
        <Press
          label="Also put it in this cycle"
          accessibilityRole="checkbox"
          accessibilityState={{ checked: isInCycle }}
          onPress={() => setIsInCycle(!isInCycle)}
          className="mt-2 min-h-13 flex-row items-center gap-3.5 px-6"
        >
          <View className="w-7 items-center">
            <View
              className={`size-5.5 items-center justify-center rounded-md border-[1.5px] ${isInCycle ? 'border-ink bg-ink' : 'border-quiet'}`}
            >
              {isInCycle && <Icon name="check" weight={1.8} className="size-4 text-canvas" />}
            </View>
          </View>
          <Words className="flex-1 text-[17px] leading-6 font-medium text-ink">
            Also put it in this cycle
          </Words>
        </Press>
      )}
    </ChoiceSheet>
  )
}
