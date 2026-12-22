import type { Editor } from '@tiptap/core'
import { type Ref, useImperativeHandle, useRef, useState } from 'react'
import { AnchoredPopup } from '../../../../shared/writing/insert/anchored-popup.tsx'
import type { IssueInsert } from '../../../../shared/writing/insert/insert-tools.tsx'
import { placeBlock } from '../../../../shared/writing/insert/place-block.ts'
import { NewIssueDialog } from '../../../issue/create/new-issue-dialog.tsx'
import type { IssueStart } from '../../../issue/create/new-issue-form.tsx'
import type { IssueContext } from '../../../issue/data/issue-context.ts'
import { IssuePicker } from './issue-picker.tsx'

const maxIssueTitle = 200

type IssueToolsProps = {
  editor: Editor
  projectId: string | null
  context: IssueContext
  ref: Ref<IssueInsert>
}

export function IssueTools({ editor, projectId, context, ref }: IssueToolsProps) {
  const [pickerPlace, setPickerPlace] = useState<number>()
  const [draft, setDraft] = useState<IssueStart>()
  const place = useRef(0)
  const field = useRef<HTMLInputElement>(null)

  function start(title: string, position: number) {
    const [team] = context.workspace.teams
    if (!team) return
    place.current = position
    setPickerPlace(undefined)
    setDraft({ team, projectId, title: title.slice(0, maxIssueTitle) })
  }
  useImperativeHandle(ref, () => ({ start, find: setPickerPlace }))

  function placeIssue(issueId: string, position: number) {
    setPickerPlace(undefined)
    placeBlock(editor, position, { type: 'issueBlock', attrs: { issueId } })
  }

  return (
    <>
      {pickerPlace !== undefined && (
        <AnchoredPopup
          editor={editor}
          position={pickerPlace}
          label="Add an existing issue"
          firstField={field}
          onClose={() => {
            setPickerPlace(undefined)
            editor.commands.focus()
          }}
          className="w-160"
        >
          <IssuePicker
            projectId={projectId}
            context={context}
            searchField={field}
            onChoose={(issueId) => placeIssue(issueId, pickerPlace)}
            onCreate={(title) => start(title, pickerPlace)}
          />
        </AnchoredPopup>
      )}
      <NewIssueDialog
        context={context}
        start={draft}
        onClose={() => setDraft(undefined)}
        onCreated={({ id }) => placeIssue(id, place.current)}
      />
    </>
  )
}
