import type { AnswerChoice, SortAnswer } from '@tracker/client'
import { View } from 'react-native'
import { Press } from '../../../shared/button/press.tsx'
import { Icon } from '../../../shared/mark/icon.tsx'
import { Words } from '../../../shared/text/words.tsx'

type AnswerBarProps = { choices: AnswerChoice[]; onChoose: (answer: SortAnswer) => void }

export function AnswerBar({ choices, onChoose }: AnswerBarProps) {
  return (
    <View className="flex-row gap-2">
      {choices.map(({ answer, icon, label, short, note }) => (
        <Press
          key={answer}
          label={label}
          accessibilityHint={note}
          onPress={() => onChoose(answer)}
          className="h-19 flex-1 items-center justify-center gap-2 rounded-2xl bg-selected"
        >
          <Icon name={icon} className="size-5.5 text-ink" />
          <Words
            numberOfLines={1}
            maxFontSizeMultiplier={1.2}
            className="text-[15px] leading-5 font-medium text-ink"
          >
            {short}
          </Words>
        </Press>
      ))}
    </View>
  )
}
