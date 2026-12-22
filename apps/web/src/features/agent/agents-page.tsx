import { useSuspenseQuery } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { formatDay } from '../../shared/date/days.ts'
import { Avatar } from '../../shared/ui/avatar.tsx'
import { Icon } from '../../shared/ui/icon.tsx'
import { DialogWindow } from '../../shared/window/dialog-window.tsx'
import type { IssueContext } from '../issue/data/issue-context.ts'
import { SettingsPage } from '../settings/settings-page.tsx'
import { type Agent, agentsQuery } from './agent-queries.ts'
import { ConnectAgent } from './connect-agent.tsx'
import { AddAgent, ManageAgent } from './edit-agent.tsx'

const minuteMilliseconds = 60_000
const activeMinutes = 5
const row =
  'flex min-h-14 w-full items-center gap-3.5 rounded-lg px-2.5 text-left transition-colors hover:bg-selected'

type OpenWindow = { step: 'add' } | { step: 'manage' | 'connect'; agentId: string; key?: string }

function describeSeen({ isConnected, lastSeenAt }: Agent, now: number) {
  if (!isConnected) return 'Disconnected'
  if (!lastSeenAt) return 'Not connected yet'
  const minutes = Math.floor((now - new Date(lastSeenAt).getTime()) / minuteMilliseconds)
  if (minutes < activeMinutes) return 'Active now'
  if (minutes < 60) return `${minutes} minutes ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return hours === 1 ? '1 hour ago' : `${hours} hours ago`
  return formatDay(new Date(lastSeenAt))
}

export function AgentsPage({ context }: { context: IssueContext }) {
  const { workspace, userId } = context
  const { data: agents, dataUpdatedAt } = useSuspenseQuery(agentsQuery(workspace.id))
  const [open, setOpen] = useState<OpenWindow>()
  const [isOpen, setIsOpen] = useState(false)
  const nameField = useRef<HTMLInputElement>(null)
  const agentId = open?.step === 'add' ? undefined : open?.agentId
  const agent = agents.find(({ id }) => id === agentId)
  const canManageAll = workspace.role === 'owner' || workspace.role === 'admin'
  const close = () => setIsOpen(false)

  function show(next: OpenWindow) {
    setOpen(next)
    setIsOpen(true)
  }

  function describeTitle() {
    if (open?.step === 'connect') return `Connect ${agent ? agent.name : 'your agent'}`
    return open?.step === 'add' ? 'Add an agent' : agent ? agent.name : 'Agent'
  }

  return (
    <SettingsPage
      title="Agents"
      intro="AI tools that take turns with your team. Pass one an issue, and it passes it back with a note."
    >
      <ul className="-mx-2.5 flex flex-col gap-0.5">
        {agents.map((item) => {
          const seen = describeSeen(item, dataUpdatedAt)
          const responsible = workspace.people.find(({ id }) => id === item.responsibleId)
          const canManage = canManageAll || item.responsibleId === userId
          const content = (
            <>
              <Avatar person={{ ...item, isAgent: true }} size="large" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm">{item.name}</span>
                <span className="block truncate font-normal text-ink-muted">
                  {item.purpose || `Added by ${responsible?.name ?? 'someone who left'}`}
                </span>
              </span>
              <span
                className={`shrink-0 font-normal ${seen === 'Active now' ? 'text-ink' : 'text-ink-muted'}`}
              >
                {seen}
              </span>
            </>
          )
          return (
            <li key={item.id} className={item.isConnected ? '' : 'opacity-60'}>
              {canManage ? (
                <button
                  type="button"
                  className={row}
                  onClick={() => show({ step: 'manage', agentId: item.id })}
                >
                  {content}
                </button>
              ) : (
                <div className={row}>{content}</div>
              )}
            </li>
          )
        })}
        <li>
          <button
            type="button"
            onClick={() => show({ step: 'add' })}
            className={`${row} min-h-11! text-ink-soft hover:text-ink`}
          >
            <span className="grid w-8 place-items-center">
              <Icon name="plus" />
            </span>
            Add an agent
          </button>
        </li>
      </ul>
      <p className="mt-8 leading-5 font-normal text-ink-muted">
        Agents can create and change issues, docs, projects, cycles and labels. They can't touch an
        issue while it's someone else's move, and only a person can mark one as done.
      </p>
      <DialogWindow title={describeTitle()} isOpen={isOpen} onClose={close} firstField={nameField}>
        {open?.step === 'add' && (
          <AddAgent
            nameField={nameField}
            organizationId={workspace.id}
            onAdded={({ id, key }) => show({ step: 'connect', agentId: id, key })}
          />
        )}
        {open?.step === 'manage' && agent && (
          <ManageAgent
            nameField={nameField}
            agent={agent}
            organizationId={workspace.id}
            onKey={(key) => show({ step: 'connect', agentId: agent.id, key })}
            onClose={close}
          />
        )}
        {open?.step === 'connect' && open.key && (
          <ConnectAgent accessKey={open.key} isSeen={Boolean(agent?.lastSeenAt)} onClose={close} />
        )}
      </DialogWindow>
    </SettingsPage>
  )
}
