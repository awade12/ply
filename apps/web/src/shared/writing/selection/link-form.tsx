import { type RefObject, useState } from 'react'
import { Button } from '../../ui/button.tsx'
import { readAddress } from './read-address.ts'

type LinkFormProps = {
  address: string
  field: RefObject<HTMLInputElement | null>
  onSave: (address: string) => void
}

export function LinkForm({ address, field, onSave }: LinkFormProps) {
  const [text, setText] = useState(address)
  const [isWrong, setIsWrong] = useState(false)
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        event.stopPropagation()
        const saved = readAddress(text)
        if (saved) onSave(saved)
        else setIsWrong(true)
      }}
      className="p-1.5"
    >
      <div className="flex items-center gap-1.5">
        <input
          ref={field}
          type="url"
          aria-label="Web address"
          aria-invalid={isWrong}
          placeholder="Paste or type a web address"
          value={text}
          onChange={(event) => {
            setText(event.target.value)
            setIsWrong(false)
          }}
          className="h-8 min-w-0 flex-1 bg-transparent px-2.5 font-normal outline-none placeholder:text-ink-muted"
        />
        <Button look="main" type="submit">
          Save link
        </Button>
      </div>
      {isWrong && (
        <p role="alert" className="px-2.5 pt-1 pb-1.5 text-danger">
          Type a web address, like example.com
        </p>
      )}
    </form>
  )
}
