import type { ReactNode } from 'react'
import { ScrollView, useWindowDimensions, View } from 'react-native'
import { Press } from '../button/press.tsx'
import { Icon } from '../mark/icon.tsx'
import { ScrollEdge } from '../surface/scroll-edge.tsx'
import { useScrollEdges } from '../surface/use-scroll-edges.ts'
import { Words } from '../text/words.tsx'
import { Sheet } from './sheet.tsx'

export type Choice<Value> = { value: Value; label: string; hint?: string; mark?: ReactNode }

type ChoiceSheetProps<Value> = {
  title: string
  isOpen: boolean
  choices: Choice<Value>[]
  selected: Value[]
  onChoose: (value: Value) => void
  onClose: () => void
  onGone?: () => void
  children?: ReactNode
}

export function ChoiceSheet<Value extends string | null>(props: ChoiceSheetProps<Value>) {
  const { title, isOpen, choices, selected, onChoose, onClose, onGone, children } = props
  const { height } = useWindowDimensions()
  const { above, below, follow } = useScrollEdges()
  return (
    <Sheet title={title} isOpen={isOpen} onClose={onClose} onGone={onGone}>
      <View>
        <ScrollView
          {...follow}
          alwaysBounceVertical={false}
          showsVerticalScrollIndicator={false}
          style={{ maxHeight: height * 0.55 }}
        >
          {choices.map(({ value, label, hint, mark }) => {
            const isSelected = selected.includes(value)
            return (
              <Press
                key={value ?? 'none'}
                label={label}
                accessibilityHint={hint}
                accessibilityState={{ selected: isSelected }}
                onPress={() => onChoose(value)}
                className="min-h-13 flex-row items-center gap-3.5 px-6 py-2"
              >
                {mark && <View className="w-7 items-center">{mark}</View>}
                <View className="flex-1">
                  <Words className="text-[17px] leading-6 font-medium text-ink">{label}</Words>
                  {hint && <Words className="text-[15px] leading-5 text-ink-muted">{hint}</Words>}
                </View>
                {isSelected && <Icon name="check" />}
              </Press>
            )
          })}
        </ScrollView>
        <ScrollEdge at="top" on="raised" shown={above} />
        <ScrollEdge at="bottom" on="raised" shown={below} />
      </View>
      {children}
    </Sheet>
  )
}
