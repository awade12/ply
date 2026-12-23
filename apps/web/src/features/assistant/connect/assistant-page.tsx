import { useSuspenseQuery } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { Button } from '../../../shared/ui/button.tsx'
import { aiLogos } from '../../landing/connect/ai-logos.ts'
import { PageSwitch } from '../../settings/pages/team/page-switch.tsx'
import { SettingRow, SettingsPage } from '../../settings/settings-page.tsx'
import type { Workspace } from '../../team/workspace-queries.ts'
import { useOpenAsk } from '../ask-context.ts'
import { assistantQuery, useAssistantChanges } from '../assistant-queries.ts'
import { KeyForm } from './key-form.tsx'

const claude = aiLogos.find(({ name }) => name === 'Claude')

export function AssistantPage({ workspace }: { workspace: Workspace }) {
  const { data: settings } = useSuspenseQuery(assistantQuery(workspace.id))
  const { connect, disconnect, change } = useAssistantChanges(workspace.id)
  const [isRemoving, setIsRemoving] = useState(false)
  const openAsk = useOpenAsk()
  const { asksFirst, hasOwnKey, isShared, sharedBy } = settings

  return (
    <SettingsPage
      title="Ply agent"
      intro="Ask for things without leaving Ply. It uses your own Anthropic account, and you pay them directly."
      error={connect.error ?? disconnect.error ?? change.error}
    >
      {sharedBy && (
        <p className="mb-6 text-sm leading-6 font-normal text-ink-soft">
          You can use it now: {sharedBy} shares their key with everyone here. What you ask goes
          through their Anthropic account. Connect your own key to use yours instead.
        </p>
      )}
      <AnimatePresence initial={false} mode="popLayout">
        <motion.div
          key={hasOwnKey ? 'connected' : 'form'}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          className="mb-6"
        >
          {hasOwnKey ? (
            <div className="flex min-h-14 items-center gap-3.5">
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-chip text-ink-soft">
                <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4 fill-current">
                  <path d={claude?.path} />
                </svg>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm">Anthropic</span>
                <span className="block font-normal text-ink-muted">Connected with your key</span>
              </span>
              {isRemoving ? (
                <>
                  <Button look="bare" onClick={() => setIsRemoving(false)}>
                    Keep it
                  </Button>
                  <Button
                    className="text-danger!"
                    disabled={disconnect.isPending}
                    onClick={() =>
                      disconnect.mutate(undefined, { onSuccess: () => setIsRemoving(false) })
                    }
                  >
                    Remove key
                  </Button>
                </>
              ) : (
                <>
                  <Button look="bare" onClick={() => setIsRemoving(true)}>
                    Remove
                  </Button>
                  <Button onClick={openAsk}>Ask Ply</Button>
                </>
              )}
            </div>
          ) : (
            <KeyForm isPending={connect.isPending} onConnect={(key) => connect.mutate(key)} />
          )}
        </motion.div>
      </AnimatePresence>
      {hasOwnKey && (
        <SettingRow
          label={`Let everyone in ${workspace.name} use it`}
          hint="They use your key without seeing it, and it adds to your bill"
        >
          <PageSwitch
            label={`Let everyone in ${workspace.name} use it`}
            isOn={isShared}
            onChange={(isOn) => change.mutate({ isShared: isOn })}
          />
        </SettingRow>
      )}
      <SettingRow
        label="Ask before every change"
        hint="When this is off, it still asks before it deletes something or marks it as done"
      >
        <PageSwitch
          label="Ask before every change"
          isOn={asksFirst}
          onChange={(isOn) => change.mutate({ asksFirst: isOn })}
        />
      </SettingRow>
    </SettingsPage>
  )
}
