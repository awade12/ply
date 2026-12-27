// A reaction shows right away, and the page asks the server for the real list afterwards.
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { type ReactionName, reactions } from '@tracker/contract'
import { AnimatePresence, motion } from 'motion/react'
import { useRef } from 'react'
import { Button } from '../../../../../shared/ui/button.tsx'
import { Icon } from '../../../../../shared/ui/icon.tsx'
import { PopoverWindow } from '../../../../../shared/window/popover-window.tsx'
import { changeReaction } from '../../../data/comment-queries.ts'
import type { IssueContext } from '../../../data/issue-context.ts'
import type { IssueDetail, IssueEvent } from '../../../data/issue-queries.ts'

type Reactions = IssueEvent['reactions']
type Change = { name: ReactionName; isOn: boolean }

function applyChange(shown: Reactions, userId: string, { name, isOn }: Change): Reactions {
  const isShown = shown.some((one) => one.name === name)
  const all = isShown || !isOn ? shown : [...shown, { name, personIds: [] }]
  return all
    .map((one) => {
      if (one.name !== name) return one
      const others = one.personIds.filter((id) => id !== userId)
      return { name, personIds: isOn ? [...others, userId] : others }
    })
    .filter(({ personIds }) => personIds.length > 0)
}

export function useReactions({ id, reactions: shown }: IssueEvent, userId: string) {
  const client = useQueryClient()
  const { mutate, error } = useMutation({
    mutationFn: ({ name, isOn }: Change) => changeReaction(id, name, isOn),
    onMutate: async (change) => {
      await client.cancelQueries({ queryKey: ['issue'] })
      client.setQueriesData<IssueDetail>({ queryKey: ['issue'] }, (detail) => {
        if (!detail?.events) return detail
        const events = detail.events.map((event) =>
          event.id === id
            ? { ...event, reactions: applyChange(event.reactions, userId, change) }
            : event,
        )
        return { ...detail, events }
      })
    },
    onSettled: () => client.invalidateQueries({ queryKey: ['issue'] }),
  })
  function toggle(name: ReactionName) {
    const isMine = shown.some((one) => one.name === name && one.personIds.includes(userId))
    mutate({ name, isOn: !isMine })
  }
  return { toggle, error }
}

export function ReactionPicker({ onPick }: { onPick: (name: ReactionName) => void }) {
  const first = useRef<HTMLButtonElement>(null)
  return (
    <PopoverWindow
      label="React"
      firstField={first}
      className="flex"
      trigger={
        <Button look="bare" size="icon" aria-label="React to comment" title="React">
          <Icon name="smile" />
        </Button>
      }
    >
      {(close) =>
        reactions.map(({ name, emoji, label }, index) => (
          <button
            key={name}
            ref={index === 0 ? first : undefined}
            type="button"
            aria-label={label}
            title={label}
            onClick={() => {
              onPick(name)
              close()
            }}
            className="grid size-9 place-items-center rounded-[7px] text-lg transition-[background-color,scale] hover:bg-chip focus-visible:bg-chip active:scale-90"
          >
            {emoji}
          </button>
        ))
      }
    </PopoverWindow>
  )
}

type ReactionListProps = {
  shown: Reactions
  context: IssueContext
  onToggle: (name: ReactionName) => void
}

export function ReactionList({ shown, context, onToggle }: ReactionListProps) {
  const { people } = context.workspace
  return (
    <div className="flex flex-wrap gap-x-3">
      <AnimatePresence initial={false} mode="popLayout">
        {reactions.map(({ name, emoji, label }) => {
          const personIds = shown.find((one) => one.name === name)?.personIds
          if (!personIds) return null
          const isMine = personIds.includes(context.userId)
          const names = personIds.map(
            (id) => people.find((person) => person.id === id)?.name ?? 'Someone who left',
          )
          return (
            <motion.button
              key={name}
              layout="position"
              type="button"
              aria-pressed={isMine}
              aria-label={`${label}: ${names.join(', ')}`}
              title={names.join(', ')}
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.5 }}
              whileTap={{ scale: 0.9 }}
              onClick={() => onToggle(name)}
              className={`mt-1.5 flex h-7 items-center gap-1.5 tabular-nums transition-colors hover:text-ink ${isMine ? 'font-medium text-ink' : 'text-ink-muted'}`}
            >
              <span className="text-[15px]">{emoji}</span>
              {personIds.length}
            </motion.button>
          )
        })}
      </AnimatePresence>
    </div>
  )
}
