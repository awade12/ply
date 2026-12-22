import type { Editor, Range } from '@tiptap/core'
import { imageTypes } from '@tracker/contract'
import { type Ref, useImperativeHandle, useRef, useState } from 'react'
import type { SlashAction } from '../menu/slash-choices.ts'
import { LinkCard } from '../selection/link-card.tsx'
import { LinkForm } from '../selection/link-form.tsx'
import { shortenAddress } from '../selection/read-address.ts'
import { SelectionMenu } from '../selection/selection-menu.tsx'
import { AnchoredPopup } from './anchored-popup.tsx'

export type InsertHandle = { choose: (action: SlashAction, typed?: Range) => void }

export type IssueInsert = {
  start: (title: string, position: number) => void
  find: (position: number) => void
}

type InsertToolsProps = {
  editor: Editor
  onImages: (files: File[], position: number) => void
  issues?: IssueInsert
  ref: Ref<InsertHandle>
}

export function InsertTools({ editor, onImages, issues, ref }: InsertToolsProps) {
  const [linkRange, setLinkRange] = useState<Range>()
  const place = useRef(0)
  const field = useRef<HTMLInputElement>(null)
  const filePicker = useRef<HTMLInputElement>(null)

  function openLink() {
    if (editor.state.selection.empty) editor.commands.extendMarkRange('link')
    const { from, to } = editor.state.selection
    setLinkRange({ from, to })
  }

  function saveLink(href: string, { from, to }: Range) {
    setLinkRange(undefined)
    if (from !== to) {
      editor.chain().focus().setTextSelection({ from, to }).setLink({ href }).run()
      return
    }
    const marks = [{ type: 'link', attrs: { href } }]
    const text = shortenAddress(href)
    editor
      .chain()
      .focus()
      .insertContentAt(from, [
        { type: 'text', text, marks },
        { type: 'text', text: ' ' },
      ])
      .run()
  }

  function choose(action: SlashAction, typed?: Range) {
    const chain = editor.chain().focus()
    if (typed) chain.deleteRange(typed)
    if (action === 'heading') chain.setNode('heading', { level: 2 })
    if (action === 'list') chain.toggleBulletList()
    if (action === 'checklist') chain.toggleTaskList()
    chain.run()

    const { from } = editor.state.selection
    place.current = from
    if (action === 'image') filePicker.current?.click()
    if (action === 'link') openLink()
    if (action === 'new-issue') issues?.start('', from)
    if (action === 'existing-issue') issues?.find(from)
  }
  useImperativeHandle(ref, () => ({ choose }))

  return (
    <>
      <SelectionMenu editor={editor} onMakeIssue={issues?.start} onLink={openLink} />
      <LinkCard editor={editor} onEdit={openLink} />
      <input
        ref={filePicker}
        type="file"
        hidden
        multiple
        accept={imageTypes.join(',')}
        onChange={(event) => {
          onImages([...(event.target.files ?? [])], place.current)
          event.target.value = ''
        }}
      />
      {linkRange && (
        <AnchoredPopup
          editor={editor}
          position={linkRange.from}
          label="Link"
          firstField={field}
          onClose={() => {
            setLinkRange(undefined)
            editor.commands.focus()
          }}
          className="w-96"
        >
          <LinkForm
            address={String(editor.getAttributes('link').href ?? '')}
            field={field}
            onSave={(href) => saveLink(href, linkRange)}
          />
        </AnchoredPopup>
      )}
    </>
  )
}
