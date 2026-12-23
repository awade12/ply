import type { ChatModel } from '@tracker/contract'
import { type RefObject, useEffect } from 'react'
import type { IssueContext } from '../../issue/data/issue-context.ts'
import { useAssistantChanges } from '../assistant-queries.ts'
import type { Chat } from '../chat/use-chat.ts'
import { AddButton } from './files/add-button.tsx'
import { FileList } from './files/file-list.tsx'
import { ModelMenu } from './model-menu.tsx'
import { SendButton } from './send-button.tsx'
import { usePage } from './use-page.tsx'

type ComposerProps = {
  context: IssueContext
  chat: Chat
  model: ChatModel
  field: RefObject<HTMLTextAreaElement | null>
}

const { timeZone } = Intl.DateTimeFormat().resolvedOptions()

export function Composer({ context, chat, model, field }: ComposerProps) {
  const page = usePage(context)
  const { change } = useAssistantChanges(context.workspace.id)
  const { draft, setDraft, files, isWorking, stop, ask } = chat

  useEffect(() => field.current?.focus({ preventScroll: true }), [field])

  function submit() {
    if (!change.isPending) ask({ page: page?.words, timeZone })
  }

  function addFiles(chosen: File[]) {
    void files.add(chosen)
    field.current?.focus()
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        submit()
      }}
      className="rounded-2xl bg-raised p-3"
    >
      <FileList files={files} onRemoved={() => field.current?.focus()} />
      <textarea
        ref={field}
        aria-label="Ask Ply"
        placeholder="Ask Ply to find, write or change something"
        value={draft}
        maxLength={20_000}
        rows={2}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return
          event.preventDefault()
          submit()
        }}
        onPaste={(event) => {
          const pasted = [...event.clipboardData.files]
          if (pasted.length === 0 || event.clipboardData.getData('text/plain')) return
          event.preventDefault()
          addFiles(pasted)
        }}
        className="block max-h-48 min-h-11 w-full resize-none bg-transparent px-1 text-sm leading-5.5 font-normal outline-none field-sizing-content placeholder:text-ink-muted"
      />
      <div className="mt-2 flex h-7 items-center gap-2 pl-1">
        <AddButton onAdd={addFiles} />
        <span className="flex min-w-0 flex-1 items-center gap-2 font-normal text-ink-muted">
          {page?.mark}
          <span className="truncate">{page?.name}</span>
        </span>
        <ModelMenu
          selected={(change.isPending && change.variables.model) || model}
          onChoose={(chosen) => change.mutate({ model: chosen })}
          nextField={field}
        />
        <SendButton
          isWorking={isWorking}
          canSend={Boolean(draft.trim()) && !files.isAdding && !change.isPending}
          onStop={stop}
        />
      </div>
    </form>
  )
}
