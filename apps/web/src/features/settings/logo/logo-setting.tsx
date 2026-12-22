import { logoTypes } from '@tracker/contract'
import { AnimatePresence, motion } from 'motion/react'
import { type ChangeEvent, useRef, useState } from 'react'
import { quick } from '../../../shared/motion/transitions.ts'
import { Button } from '../../../shared/ui/button.tsx'
import { WorkspaceLogo } from '../../team/avatar/workspace-logo.tsx'
import type { Workspace } from '../../team/workspace-queries.ts'
import { SettingRow } from '../settings-page.tsx'
import { LogoRules } from './logo-rules.tsx'
import { type LogoDraft, type LogoProblems, readLogo } from './read-logo.ts'
import { useLogo } from './use-logo.ts'

export function LogoSetting({ workspace }: { workspace: Workspace }) {
  const field = useRef<HTMLInputElement>(null)
  const [draft, setDraft] = useState<LogoDraft>()
  const [problems, setProblems] = useState<LogoProblems>({})
  const [readError, setReadError] = useState<Error>()
  const { save, remove } = useLogo(workspace.id)
  const error = readError ?? save.error ?? remove.error
  const isBusy = save.isPending || remove.isPending

  function startOver() {
    setDraft(undefined)
    setProblems({})
    setReadError(undefined)
    save.reset()
    remove.reset()
  }

  async function open(event: ChangeEvent<HTMLInputElement>) {
    const [chosen] = event.target.files ?? []
    event.target.value = ''
    if (!chosen) return
    startOver()
    try {
      const result = await readLogo(chosen)
      if ('draft' in result) setDraft(result.draft)
      else setProblems(result.problems)
    } catch (problem) {
      setReadError(problem instanceof Error ? problem : new Error('This file can’t be opened.'))
    }
  }

  return (
    <SettingRow label="Logo" hint={<LogoRules problems={problems} />}>
      <input
        ref={field}
        type="file"
        hidden
        accept={logoTypes.join(',')}
        aria-label="Logo file"
        onChange={open}
      />
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={draft?.source ?? workspace.logoId ?? 'letter'}
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={quick}
          className="flex max-w-full flex-col gap-3 py-1 @2xl:items-end"
        >
          <div className="flex max-w-full items-center gap-4">
            {draft && (
              <span className="flex min-w-0 items-center gap-2.5 text-sm font-semibold">
                <WorkspaceLogo workspace={workspace} source={draft.source} />
                <span className="truncate">{workspace.name}</span>
              </span>
            )}
            <WorkspaceLogo workspace={workspace} source={draft?.source} isLarge />
          </div>
          {draft ? (
            <div className="flex gap-1.5">
              <Button look="bare" disabled={isBusy} onClick={startOver}>
                Cancel
              </Button>
              <Button
                look="main"
                disabled={isBusy}
                onClick={() => save.mutate(draft.file, { onSuccess: startOver })}
              >
                Use this logo
              </Button>
            </div>
          ) : (
            <div className="flex gap-1.5">
              {workspace.logoId && (
                <Button look="bare" disabled={isBusy} onClick={() => remove.mutate()}>
                  Remove
                </Button>
              )}
              <Button disabled={isBusy} onClick={() => field.current?.click()}>
                {workspace.logoId ? 'Change logo' : 'Add logo'}
              </Button>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
      <p role="alert" className="text-danger">
        {error?.message ?? (Object.keys(problems).length > 0 && 'That logo can’t be used yet.')}
      </p>
    </SettingRow>
  )
}
