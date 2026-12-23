// Ply goes on once every question has an answer, because Claude asked for them together.
import type { ChatQuestion } from '@tracker/contract'
import { motion } from 'motion/react'
import { useState } from 'react'
import { cascade, rise } from '../../../shared/motion/transitions.ts'
import { Button } from '../../../shared/ui/button.tsx'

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
    <motion.div variants={cascade} initial="hidden" animate="shown" className="flex flex-col gap-4">
      {questions.map(({ id, text, details, yes, no }) => (
        <motion.div key={id} role="group" aria-label={text} variants={rise}>
          <p className="text-sm leading-5.5 wrap-anywhere">{text}</p>
          {details.length > 0 && (
            <dl className="mt-2 flex flex-col gap-1.5 leading-5 font-normal">
              {details.map((detail) => (
                <div key={detail.label} className="flex gap-3">
                  <dt className="w-20 shrink-0 text-ink-muted">{detail.label}</dt>
                  <dd className="min-w-0 text-ink-soft wrap-anywhere whitespace-pre-wrap">
                    {detail.text}
                  </dd>
                </div>
              ))}
            </dl>
          )}
          {id in answers ? (
            <p className="mt-2 font-normal text-ink-muted">{answers[id] ? yes : no}</p>
          ) : (
            <div className="mt-3 flex gap-1.5">
              <Button look="main" onClick={() => answer(id, true)}>
                {yes}
              </Button>
              <Button look="bare" onClick={() => answer(id, false)}>
                {no}
              </Button>
            </div>
          )}
        </motion.div>
      ))}
    </motion.div>
  )
}
