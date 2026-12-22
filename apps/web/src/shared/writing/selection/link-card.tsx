import type { Editor } from '@tiptap/core'
import { useEditorState } from '@tiptap/react'
import { BubbleMenu } from '@tiptap/react/menus'
import { Button } from '../../ui/button.tsx'
import { shortenAddress } from './read-address.ts'

export function LinkCard({ editor, onEdit }: { editor: Editor; onEdit: () => void }) {
  const address = useEditorState({
    editor,
    selector: ({ editor: current }) => String(current.getAttributes('link').href ?? ''),
  })
  return (
    <BubbleMenu
      editor={editor}
      pluginKey="linkCard"
      shouldShow={({ editor: current, element, view, state }) =>
        state.selection.empty &&
        current.isActive('link') &&
        (view.hasFocus() || element.contains(document.activeElement))
      }
      options={{ placement: 'bottom-start', offset: 8 }}
      className="z-20"
    >
      <div className="flex max-w-[calc(100vw-2rem)] items-center gap-0.5 rounded-[10px] border border-line-strong bg-popup p-1 shadow-2xl shadow-black/60">
        <span className="max-w-64 truncate pr-2 pl-2.5 font-normal text-ink-soft">
          {shortenAddress(address)}
        </span>
        <a
          href={address}
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-8 items-center rounded-[7px] bg-chip px-3 hover:brightness-125"
        >
          Open
        </a>
        <Button look="bare" onClick={onEdit}>
          Edit
        </Button>
        <Button
          look="bare"
          onClick={() => editor.chain().focus().extendMarkRange('link').unsetLink().run()}
        >
          Remove
        </Button>
      </div>
    </BubbleMenu>
  )
}
