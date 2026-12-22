import { type FormEvent, type RefObject, useState } from 'react'
import { Button } from '../../shared/ui/button.tsx'
import { type Agent, useAgentChanges } from './agent-queries.ts'

type Details = { name: string; purpose: string }

type NameField = { nameField: RefObject<HTMLInputElement | null> }

type DetailFieldsProps = Details & NameField & { onChange: (details: Details) => void }

const field =
  'w-full bg-transparent outline-none placeholder:font-normal placeholder:text-ink-muted'

function DetailFields({ name, purpose, nameField, onChange }: DetailFieldsProps) {
  return (
    <>
      <input
        ref={nameField}
        aria-label="Name"
        placeholder="Name, like Coding agent"
        value={name}
        maxLength={60}
        onChange={(event) => onChange({ name: event.target.value, purpose })}
        className={`text-xl leading-8 font-semibold ${field}`}
      />
      <input
        aria-label="What it does"
        placeholder="What does it do?"
        value={purpose}
        maxLength={200}
        onChange={(event) => onChange({ name, purpose: event.target.value })}
        className={`text-[15px] leading-7 font-normal text-ink-soft ${field}`}
      />
    </>
  )
}

function Problem({ error }: { error: Error | null }) {
  if (!error) return null
  return (
    <p role="alert" className="mt-3 text-danger">
      {error.message}
    </p>
  )
}

type AddAgentProps = NameField & {
  organizationId: string
  onAdded: (added: { id: string; key: string }) => void
}

export function AddAgent({ nameField, organizationId, onAdded }: AddAgentProps) {
  const [details, setDetails] = useState<Details>({ name: '', purpose: '' })
  const { add } = useAgentChanges(organizationId)

  function submit(event: FormEvent) {
    event.preventDefault()
    if (details.name.trim() && !add.isPending) add.mutate(details, { onSuccess: onAdded })
  }

  return (
    <form onSubmit={submit} className="px-6 pt-2 pb-5">
      <DetailFields {...details} nameField={nameField} onChange={setDetails} />
      <Problem error={add.error} />
      <div className="mt-6 flex justify-end">
        <Button type="submit" look="main" disabled={!details.name.trim() || add.isPending}>
          Add agent
        </Button>
      </div>
    </form>
  )
}

type ManageAgentProps = NameField & {
  agent: Agent
  organizationId: string
  onKey: (key: string) => void
  onClose: () => void
}

export function ManageAgent(props: ManageAgentProps) {
  const { nameField, agent, organizationId, onKey, onClose } = props
  const [details, setDetails] = useState<Details>({ name: agent.name, purpose: agent.purpose })
  const [isConfirming, setIsConfirming] = useState(false)
  const { edit, replaceKey, disconnect } = useAgentChanges(organizationId)
  const isBusy = edit.isPending || replaceKey.isPending || disconnect.isPending
  const isChanged = details.name !== agent.name || details.purpose !== agent.purpose

  function save(event: FormEvent) {
    event.preventDefault()
    if (!details.name.trim() || isBusy) return
    if (isChanged) edit.mutate({ agentId: agent.id, ...details }, { onSuccess: onClose })
    else onClose()
  }

  const getKey = () => replaceKey.mutate(agent.id, { onSuccess: ({ key }) => onKey(key) })

  return (
    <form onSubmit={save} className="px-6 pt-2 pb-5">
      <DetailFields {...details} nameField={nameField} onChange={setDetails} />
      <Problem error={edit.error ?? replaceKey.error ?? disconnect.error} />
      {isConfirming && (
        <p className="mt-5 leading-5 font-normal text-ink-soft">
          Its key stops working right away, and its open issues come to you. You can connect it
          again later.
        </p>
      )}
      <div className="mt-6 flex flex-wrap items-center gap-2">
        {isConfirming ? (
          <>
            <Button
              className="text-danger!"
              disabled={isBusy}
              onClick={() => disconnect.mutate(agent.id, { onSuccess: onClose })}
            >
              Disconnect
            </Button>
            <Button look="bare" onClick={() => setIsConfirming(false)}>
              Keep it
            </Button>
          </>
        ) : (
          <>
            {agent.isConnected && (
              <Button look="bare" className="-ml-3" onClick={() => setIsConfirming(true)}>
                Disconnect…
              </Button>
            )}
            <Button
              look="bare"
              className={agent.isConnected ? '' : '-ml-3'}
              disabled={isBusy}
              onClick={getKey}
            >
              {agent.isConnected ? 'Replace the key' : 'Connect again'}
            </Button>
            <Button
              type="submit"
              look="main"
              className="ml-auto"
              disabled={!details.name.trim() || isBusy}
            >
              {isChanged ? 'Save' : 'Done'}
            </Button>
          </>
        )}
      </div>
    </form>
  )
}
