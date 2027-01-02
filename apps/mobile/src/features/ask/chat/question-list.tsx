// Ply goes on once every question has an answer, because Claude asked for them together.
import type { ChatQuestion } from '@tracker/contract'
import { useState } from 'react'
import { View } from 'react-native'
import { Button } from '../../../shared/button/button.tsx'
import { Words } from '../../../shared/text/words.tsx'

type QuestionListProps = {
  questions: ChatQuestion[]
  onAnswer: (answers: Record<string, boolean>) => void
}

export function QuestionList({ questions, onAnswer }: QuestionListProps) {
  const [answers, setAnswers] = useState<Record<string, boolean>>({})

  function answer(id: string, isYes: boolean) {
    const next = { ...answers, [id]: isYes }
    setAnswers(next)
    if (questions.every((question) => question.id in next)) onAnswer(next)
  }

  return (
    <View className="gap-7">
      {questions.map(({ id, text, details, yes, no }) => (
        <View key={id}>
          <Words className="text-[17px] leading-6 font-medium text-ink">{text}</Words>
          {details.map((detail) => (
            <View key={detail.label} className="pt-2.5">
              <Words className="text-sm leading-5 text-ink-muted">{detail.label}</Words>
              <Words selectable className="text-base leading-6 text-ink-soft">
                {detail.text}
              </Words>
            </View>
          ))}
          {id in answers ? (
            <Words className="pt-3 text-base leading-6 text-ink-muted">
              {answers[id] ? yes : no}
            </Words>
          ) : (
            <View className="flex-row gap-2.5 pt-4">
              <Button look="main" className="flex-1" onPress={() => answer(id, true)}>
                {yes}
              </Button>
              <Button look="quiet" className="flex-1" onPress={() => answer(id, false)}>
                {no}
              </Button>
            </View>
          )}
        </View>
      ))}
    </View>
  )
}
