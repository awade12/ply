// What was chosen opens once the sheet is gone, because an iPhone shows one thing on top at a time.
import { useRef, useState } from 'react'
import { Press } from '../../../../shared/button/press.tsx'
import { Icon } from '../../../../shared/mark/icon.tsx'
import { ChoiceSheet } from '../../../../shared/sheet/choice-sheet.tsx'
import type { FilePlace } from './pick-files.ts'

const places: { value: FilePlace; label: string; mark: React.ReactNode }[] = [
  { value: 'photos', label: 'Photos', mark: <Icon name="image" /> },
  { value: 'files', label: 'Files', mark: <Icon name="document" /> },
]

export function AddButton({ onAdd }: { onAdd: (place: FilePlace) => void }) {
  const [isOpen, setIsOpen] = useState(false)
  const chosen = useRef<FilePlace>(undefined)

  function open() {
    if (chosen.current) onAdd(chosen.current)
    chosen.current = undefined
  }

  return (
    <>
      <Press
        label="Add files"
        onPress={() => setIsOpen(true)}
        className="size-11 items-center justify-center"
      >
        <Icon name="attach" className="size-5.5 text-ink-muted" />
      </Press>
      <ChoiceSheet
        title="Add to your question"
        isOpen={isOpen}
        choices={places}
        selected={[]}
        onClose={() => setIsOpen(false)}
        onGone={open}
        onChoose={(place) => {
          chosen.current = place
          setIsOpen(false)
        }}
      />
    </>
  )
}
