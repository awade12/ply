import { useMutation, useQueryClient } from '@tanstack/react-query'
import { randomUUID } from 'expo-crypto'
import { useState } from 'react'
import { Button } from '../../../shared/button/button.tsx'
import { useWork } from '../../../shared/data/work.tsx'
import { Sheet } from '../../../shared/sheet/sheet.tsx'
import { Field } from '../../../shared/text/field.tsx'
import { createAddComment } from './add-comment.ts'

type CommentSheetProps = { issueId: string; isOpen: boolean; onClose: () => void }

export function CommentSheet({ issueId, isOpen, onClose }: CommentSheetProps) {
  const { api, userId } = useWork()
  const [text, setText] = useState('')
  const add = useMutation(createAddComment(useQueryClient(), api, userId))

  function send() {
    add.mutate({ issueId, text: text.trim(), key: randomUUID() })
    setText('')
    onClose()
  }

  return (
    <Sheet title="Leave a comment" isOpen={isOpen} onClose={onClose}>
      <Field
        label="Leave a comment"
        hint="What do you think?"
        autoFocus
        multiline
        scrollEnabled
        maxLength={10_000}
        value={text}
        onChangeText={setText}
        className="mt-1 max-h-60 min-h-24 px-6 font-sans text-[18px] leading-[26px] tracking-[0px] text-ink"
      />
      <Button look="main" className="mx-5 mt-3 min-h-13" isDisabled={!text.trim()} onPress={send}>
        Send
      </Button>
    </Sheet>
  )
}
