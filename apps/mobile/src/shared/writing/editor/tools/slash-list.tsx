import type { SlashAction, SlashChoice } from '@tracker/client'
import { View } from 'react-native'
import { Press } from '../../../button/press.tsx'
import { Icon } from '../../../mark/icon.tsx'
import { Words } from '../../../text/words.tsx'

const listShadow = '0 12px 32px rgba(0, 0, 0, 0.5)'

type SlashListProps = { choices: SlashChoice[]; onChoose: (action: SlashAction) => void }

export function SlashList({ choices, onChoose }: SlashListProps) {
  return (
    <View
      style={{ boxShadow: listShadow }}
      className="mx-5 flex-row flex-wrap rounded-3xl bg-selected p-2"
    >
      {choices.map(({ action, label, icon }) => (
        <Press
          key={action}
          label={label}
          onPress={() => onChoose(action)}
          className="h-12 w-1/2 flex-row items-center gap-3 px-3"
        >
          <Icon name={icon} className="size-6 text-ink-soft" />
          <Words numberOfLines={1} className="flex-1 text-[17px] leading-6 font-medium text-ink">
            {label}
          </Words>
        </Press>
      ))}
    </View>
  )
}
