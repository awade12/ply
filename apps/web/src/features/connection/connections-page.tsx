import { useSuspenseQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { AnimatePresence, motion } from 'motion/react'
import { formatDay } from '../../shared/date/days.ts'
import { CopyText } from '../../shared/text/copy-text.tsx'
import { Button } from '../../shared/ui/button.tsx'
import { Icon } from '../../shared/ui/icon.tsx'
import { agentsQuery } from '../agent/agent-queries.ts'
import { SettingsPage } from '../settings/settings-page.tsx'
import type { Workspace } from '../team/workspace-queries.ts'
import { connectionsQuery, useDisconnectApp } from './connection-queries.ts'
import { KeyList } from './keys/key-list.tsx'
import { WebhookList } from './webhooks/webhook-list.tsx'

export function ConnectionsPage({ workspace }: { workspace: Workspace }) {
  const { data: connections } = useSuspenseQuery(connectionsQuery(workspace.id))
  const { data: agents } = useSuspenseQuery(agentsQuery(workspace.id))
  const disconnect = useDisconnectApp(workspace.id)
  const address = `${window.location.origin}/api/mcp`

  return (
    <SettingsPage
      title="Connections"
      intro="Use Ply from Claude and other AI apps. They work as you, and only see what you can see."
      error={disconnect.error}
    >
      <AnimatePresence initial={false}>
        {connections.map(({ id, name, connectedAt }) => (
          <motion.div
            key={id}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="flex min-h-14 items-center gap-3.5">
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-chip text-ink-soft">
                <Icon name="agent" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm">{name}</span>
                <span className="block font-normal text-ink-muted">
                  Connected {formatDay(new Date(connectedAt))}
                </span>
              </span>
              <Button
                look="bare"
                aria-label={`Disconnect ${name}`}
                disabled={disconnect.isPending}
                onClick={() => disconnect.mutate(id)}
              >
                Disconnect
              </Button>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
      <div className={`flex flex-col gap-6 ${connections.length > 0 ? 'mt-8' : ''}`}>
        <CopyText label="Address" hint="Paste it into any app that supports MCP" text={address} />
        <CopyText
          label="Claude Code"
          hint="Run this in a terminal, then type /mcp in Claude Code to sign in"
          text={`claude mcp add --transport http --scope user ply ${address}`}
        />
      </div>
      <p className="mt-8 leading-5 font-normal text-ink-muted">
        Your browser opens and asks before anything connects. There is no key to copy.
      </p>
      {agents.length > 0 && (
        <Link
          to="/$workspace/settings/agents"
          params={{ workspace: workspace.slug }}
          className="mt-3 inline-block font-normal text-ink-soft underline-offset-4 hover:text-ink hover:underline"
        >
          Agents with their own key ({agents.length})
        </Link>
      )}
      <KeyList organizationId={workspace.id} />
      {workspace.role !== 'member' && <WebhookList organizationId={workspace.id} />}
    </SettingsPage>
  )
}
