import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { AnimatePresence, motion } from 'motion/react'
import { type RefObject, useEffect, useRef } from 'react'
import { useDrop } from '../../shared/file/use-drop.ts'
import { quick, slideIn } from '../../shared/motion/transitions.ts'
import { Button } from '../../shared/ui/button.tsx'
import { Icon } from '../../shared/ui/icon.tsx'
import type { IssueContext } from '../issue/data/issue-context.ts'
import { assistantQuery, chatQuery } from './assistant-queries.ts'
import { ChatList } from './chat/entries/chat-list.tsx'
import { QuestionList } from './chat/question-list.tsx'
import type { Chat } from './chat/use-chat.ts'
import { Composer } from './write/composer.tsx'

type AskPanelProps = {
  context: IssueContext
  chat: Chat
  field: RefObject<HTMLTextAreaElement | null>
  onClose: () => void
}

const nearBottom = 80

export function AskPanel({ context, chat, field, onClose }: AskPanelProps) {
  const { workspace } = context
  const { data: settings, error } = useQuery(assistantQuery(workspace.id))
  const { data: saved } = useQuery(chatQuery(workspace.id))
  const { asked, writing, problem, isWorking, takeTurn, startOver } = chat
  const drop = useDrop(Boolean(settings?.isReady), (files) => {
    void chat.files.add(files)
    field.current?.focus()
  })
  const list = useRef<HTMLDivElement>(null)
  const isFollowing = useRef(true)
  const isEmpty = saved?.entries.length === 0 && !asked
  const canTryAgain = Boolean(saved?.isUnfinished) && !isWorking

  useEffect(() => {
    if (isFollowing.current) list.current?.scrollTo({ top: list.current.scrollHeight })
  }, [saved, asked, writing, problem, isWorking])

  return (
    <div className="relative flex min-h-0 flex-1 flex-col" {...drop.handlers}>
      <motion.header
        variants={slideIn}
        className="flex h-12 shrink-0 items-center gap-0.5 pr-3 pl-5"
      >
        <h2 className="flex-1 text-sm font-semibold">Ask Ply</h2>
        {!isEmpty && (
          <Button
            look="bare"
            size="icon"
            aria-label="New chat"
            title="New chat"
            onClick={() => {
              void startOver()
              field.current?.focus()
            }}
          >
            <Icon name="plus" />
          </Button>
        )}
        <Button look="bare" size="icon" aria-label="Close" title="Close (⌘J)" onClick={onClose}>
          <Icon name="close" />
        </Button>
      </motion.header>
      <motion.div
        ref={list}
        variants={slideIn}
        onScroll={({ currentTarget: { scrollTop, scrollHeight, clientHeight } }) => {
          isFollowing.current = scrollHeight - scrollTop - clientHeight < nearBottom
        }}
        className="scroll-fade relative flex min-h-0 flex-1 flex-col gap-4 *:shrink-0 overflow-y-auto px-5 py-3"
      >
        {settings && !settings.isReady && (
          <div>
            <p className="text-sm leading-5.5 font-normal text-ink-soft">
              Connect your own AI first. You pay your provider directly, and Ply never shows your
              key to anyone.
            </p>
            <Link
              to="/$workspace/settings/ply-agent"
              params={{ workspace: workspace.slug }}
              className="mt-3 inline-flex h-8 items-center rounded-[7px] bg-accent px-3 font-semibold text-accent-ink"
            >
              Connect it
            </Link>
          </div>
        )}
        {settings?.isReady && isEmpty && (
          <p className="text-sm leading-5.5 font-normal text-ink-muted">
            Ask about your work, or have Ply write issues and notes for you. It knows which page you
            have open.
          </p>
        )}
        {saved && (
          <ChatList
            chat={saved}
            workspace={workspace.slug}
            asked={asked}
            writing={writing}
            isWorking={isWorking}
          />
        )}
        {saved && !isWorking && saved.questions.length > 0 && (
          <QuestionList
            key={saved.questions.map(({ id }) => id).join()}
            questions={saved.questions}
            onAnswer={(answers) => takeTurn({ kind: 'answer', answers })}
          />
        )}
        {(problem ?? error?.message) && (
          <p role="alert" className="leading-5 font-normal text-danger">
            {problem ?? error?.message}
          </p>
        )}
        {canTryAgain && (
          <Button className="self-start" onClick={() => takeTurn({ kind: 'again' })}>
            {problem ? 'Try again' : 'Continue'}
          </Button>
        )}
      </motion.div>
      {settings?.isReady && (
        <motion.div variants={slideIn} className="shrink-0 px-3 pb-3">
          <Composer context={context} chat={chat} model={settings.model} field={field} />
        </motion.div>
      )}
      <AnimatePresence>
        {drop.isOver && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={quick}
            className="pointer-events-none absolute inset-0 grid place-items-center bg-canvas/85 text-sm"
          >
            Drop to add it to your question
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  )
}
