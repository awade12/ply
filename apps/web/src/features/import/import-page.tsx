import { type LinearIssue, readLinearExport } from '@tracker/contract'
import { AnimatePresence, motion } from 'motion/react'
import { type ChangeEvent, useRef, useState } from 'react'
import { Button } from '../../shared/ui/button.tsx'
import type { IssueContext } from '../issue/data/issue-context.ts'
import { SettingsPage } from '../settings/settings-page.tsx'
import { ImportPreview } from './preview/import-preview.tsx'

type ImportPageProps = { context: IssueContext; startTeam?: string }

type ChosenFile = { name: string; issues: LinearIssue[] }

export function ImportPage({ context, startTeam }: ImportPageProps) {
  const field = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<ChosenFile>()
  const [error, setError] = useState<Error | null>(null)

  async function open(event: ChangeEvent<HTMLInputElement>) {
    const [chosen] = event.target.files ?? []
    event.target.value = ''
    if (!chosen) return
    try {
      setFile({ name: chosen.name, issues: readLinearExport(await chosen.text()) })
      setError(null)
    } catch (problem) {
      setFile(undefined)
      setError(problem instanceof Error ? problem : new Error('This file can’t be opened.'))
    }
  }

  return (
    <SettingsPage
      title="Import from Linear"
      intro="Bring your issues over from a file. You see everything before it’s added."
      error={error}
    >
      <input
        ref={field}
        type="file"
        accept=".csv,text/csv"
        aria-label="Linear export"
        onChange={open}
        className="hidden"
      />
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={file ? 'preview' : 'choose'}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
        >
          {file ? (
            <ImportPreview
              key={file.name + file.issues.length}
              fileName={file.name}
              source={file.issues}
              context={context}
              startTeam={startTeam}
              onChooseFile={() => field.current?.click()}
            />
          ) : (
            <>
              <ol className="mb-6 flex list-decimal flex-col gap-2 pl-5 text-sm leading-6 font-normal text-ink-soft marker:text-ink-muted">
                <li>In Linear, open Settings, then Import Export, and click Export data.</li>
                <li>Linear emails you a link. Download the file.</li>
                <li>Choose that file here.</li>
              </ol>
              <Button look="main" onClick={() => field.current?.click()}>
                Choose file
              </Button>
              <p className="mt-6 font-normal text-ink-muted">
                Not an admin there? Open any list of issues in Linear, press ⌘K and export it as
                CSV.
              </p>
            </>
          )}
        </motion.div>
      </AnimatePresence>
    </SettingsPage>
  )
}
