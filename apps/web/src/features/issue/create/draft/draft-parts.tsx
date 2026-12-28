import { AnimatePresence } from 'motion/react'
import { useEffect, useRef } from 'react'
import { UnfoldItem } from '../../../../shared/motion/unfold-item.tsx'
import { Avatar } from '../../../../shared/ui/avatar.tsx'
import { Button } from '../../../../shared/ui/button.tsx'
import { ChoiceMenu } from '../../../../shared/ui/choice-menu.tsx'
import { Icon } from '../../../../shared/ui/icon.tsx'
import { chooseHolder } from '../../../person/holder-choices.tsx'
import type { IssueContext } from '../../data/issue-context.ts'
import { createPart, type DraftPart } from './issue-draft.ts'

type DraftPartsProps = {
  parts: DraftPart[]
  teamId: string
  context: IssueContext
  onChange: (parts: DraftPart[]) => void
}

const maxParts = 50

export function DraftParts({ parts, teamId, context, onChange }: DraftPartsProps) {
  const { workspace, userId } = context
  const list = useRef<HTMLUListElement>(null)
  const addedKey = useRef<number>(undefined)
  const change = (key: number, next: Partial<DraftPart>) =>
    onChange(parts.map((part) => (part.key === key ? { ...part, ...next } : part)))

  useEffect(() => {
    if (!parts.some(({ key }) => key === addedKey.current)) return
    list.current?.querySelector<HTMLInputElement>(`[data-part="${addedKey.current}"]`)?.focus()
    addedKey.current = undefined
  }, [parts])

  function add() {
    if (parts.length >= maxParts) return
    const part = createPart()
    addedKey.current = part.key
    onChange([...parts, part])
  }

  return (
    <section aria-label="Sub-issues" className="mt-3">
      <ul ref={list} className="-mx-1.5">
        <AnimatePresence initial={false}>
          {parts.map(({ key, title, holderId }) => {
            const holder = workspace.people.find(({ id }) => id === holderId)
            return (
              <UnfoldItem key={key}>
                <div className="flex h-9 items-center gap-1 rounded-[7px] pr-1 pl-1.5 focus-within:bg-chip">
                  <Icon name="under" className="mr-1.5 text-ink-muted" />
                  <input
                    data-part={key}
                    aria-label="Sub-issue title"
                    placeholder="What needs doing?"
                    value={title}
                    maxLength={200}
                    onChange={(event) => change(key, { title: event.target.value })}
                    onKeyDown={(event) => {
                      if (event.key !== 'Enter' || event.metaKey || event.ctrlKey) return
                      if (event.nativeEvent.isComposing) return
                      event.preventDefault()
                      if (title.trim()) add()
                    }}
                    className="min-w-0 flex-1 bg-transparent outline-none placeholder:font-normal placeholder:text-ink-muted"
                  />
                  <ChoiceMenu
                    selected={holderId}
                    choices={chooseHolder(workspace.people, userId, teamId)}
                    onChoose={(next) => change(key, { holderId: next })}
                    trigger={
                      <Button
                        look="bare"
                        size="icon"
                        aria-label={`Whose move: ${holder?.name ?? 'no one yet'}`}
                      >
                        <Avatar person={holder} />
                      </Button>
                    }
                  />
                  <Button
                    look="bare"
                    size="icon"
                    aria-label={`Leave out ${title || 'this sub-issue'}`}
                    onClick={() => onChange(parts.filter((part) => part.key !== key))}
                  >
                    <Icon name="close" />
                  </Button>
                </div>
              </UnfoldItem>
            )
          })}
        </AnimatePresence>
      </ul>
      {parts.length < maxParts && (
        <button
          type="button"
          onClick={add}
          className="-mx-1.5 flex h-8 items-center gap-2.5 rounded-[7px] px-1.5 text-ink-muted transition-colors hover:bg-chip hover:text-ink"
        >
          <Icon name="plus" />
          Add sub-issue
        </button>
      )}
    </section>
  )
}
