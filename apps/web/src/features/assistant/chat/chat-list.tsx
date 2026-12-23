// A message keeps its place when its saved copy arrives, so it only moves in once.
import { Link } from '@tanstack/react-router'
import type { AssistantChat, ChatEntry, ChatStep } from '@tracker/contract'
import { AnimatePresence, motion, type Variants } from 'motion/react'
import { PlyMark } from '../../../shared/brand/ply-mark.tsx'
import { cascade, gentle, rise } from '../../../shared/motion/transitions.ts'
import { MarkdownText } from '../../../shared/writing/markdown/markdown-text.tsx'
import { StatusMark } from '../../issue/marks/status-mark.tsx'
import { describeSteps } from './describe-steps.ts'

type Group =
  | { kind: 'ask' | 'reply'; key: string; text: string }
  | { kind: 'steps'; key: string; steps: ChatStep[] }

const riseLate: Variants = {
  hidden: rise.hidden ?? {},
  shown: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { ...gentle, delay: 0.25 } },
}

const leave = { opacity: 0, transition: { duration: 0.14 } }

function groupEntries(entries: ChatEntry[], asked: string | undefined, writing: string) {
  const groups: Group[] = []
  for (const entry of entries) {
    const last = groups.at(-1)
    const key = `${groups.length}`
    if (entry.kind !== 'step') groups.push({ kind: entry.kind, key, text: entry.text })
    else if (last?.kind === 'steps') last.steps.push(entry)
    else groups.push({ kind: 'steps', key, steps: [entry] })
  }
  if (asked) groups.push({ kind: 'ask', key: `${groups.length}`, text: asked })
  if (writing) groups.push({ kind: 'reply', key: `${groups.length}`, text: writing })
  return groups
}

function Asked({ text }: { text: string }) {
  return (
    <p className="ml-auto w-fit max-w-[85%] rounded-2xl bg-selected px-3.5 py-2 text-sm leading-5.5 font-normal wrap-anywhere whitespace-pre-wrap">
      {text}
    </p>
  )
}

const Reply = ({ text }: { text: string }) => (
  <MarkdownText text={text} className="text-sm leading-5.5 font-normal" />
)

type IssueRowProps = { issue: NonNullable<ChatStep['issue']>; workspace: string }

function IssueRow({ issue, workspace }: IssueRowProps) {
  const { name, title, status, holder } = issue
  const [team = '', number = ''] = name.split('-')
  return (
    <Link
      to="/$workspace/$team/$number"
      params={{ workspace, team, number }}
      className="-mx-2 flex items-start gap-2.5 rounded-lg px-2 py-1.5 transition-colors hover:bg-selected"
    >
      <span className="flex h-5 items-center">
        <StatusMark status={status} />
      </span>
      <span className="min-w-0">
        <span className="block text-sm leading-5">{title}</span>
        <span className="block font-normal text-ink-muted">
          {name}, {holder ? `${holder}’s move` : 'no one’s move yet'}
        </span>
      </span>
    </Link>
  )
}

function Steps({ steps, workspace }: { steps: ChatStep[]; workspace: string }) {
  const others = steps.filter(({ issue }) => !issue)
  return (
    <motion.div variants={cascade} className="flex flex-col gap-2">
      {others.length > 0 && (
        <motion.p
          variants={rise}
          className="flex items-start gap-2 leading-5 font-normal text-ink-muted"
        >
          <span className="flex h-5 shrink-0 items-center">
            <PlyMark className="h-3.5" />
          </span>
          <span className="min-w-0 wrap-anywhere">{describeSteps(others)}</span>
        </motion.p>
      )}
      {steps.map(
        (step) =>
          step.issue && (
            <motion.div key={step.id} variants={rise}>
              <IssueRow issue={step.issue} workspace={workspace} />
            </motion.div>
          ),
      )}
    </motion.div>
  )
}

type ChatListProps = {
  chat: AssistantChat
  workspace: string
  asked?: string
  writing: string
  isWorking: boolean
}

export function ChatList({ chat, workspace, asked, writing, isWorking }: ChatListProps) {
  return (
    <>
      <AnimatePresence initial={false} mode="popLayout">
        {groupEntries(chat.entries, asked, writing).map((group) => (
          <motion.div
            key={`${group.kind}-${group.key}`}
            variants={rise}
            initial="hidden"
            animate="shown"
            exit={leave}
          >
            {group.kind === 'ask' && <Asked text={group.text} />}
            {group.kind === 'reply' && <Reply text={group.text} />}
            {group.kind === 'steps' && <Steps steps={group.steps} workspace={workspace} />}
          </motion.div>
        ))}
      </AnimatePresence>
      <AnimatePresence mode="popLayout">
        {isWorking && !writing && (
          <motion.p
            key="working"
            role="status"
            variants={riseLate}
            initial="hidden"
            animate="shown"
            exit={leave}
            className="flex items-center gap-2 leading-5 font-normal text-ink-muted"
          >
            <PlyMark className="h-4" isWorking />
            Working on it
          </motion.p>
        )}
      </AnimatePresence>
    </>
  )
}
