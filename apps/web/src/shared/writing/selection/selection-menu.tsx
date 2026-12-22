import type { Editor } from '@tiptap/core'
import { TextSelection } from '@tiptap/pm/state'
import { useEditorState } from '@tiptap/react'
import { BubbleMenu } from '@tiptap/react/menus'
import { Button } from '../../ui/button.tsx'
import { Icon } from '../../ui/icon.tsx'

type SelectionMenuProps = {
  editor: Editor
  onMakeIssue?: (text: string, end: number) => void
  onLink: () => void
}

export function SelectionMenu({ editor, onMakeIssue, onLink }: SelectionMenuProps) {
  const active = useEditorState({
    editor,
    selector: ({ editor: current }) => ({
      bold: current.isActive('bold'),
      italic: current.isActive('italic'),
      heading: current.isActive('heading'),
      list: current.isActive('bulletList'),
      link: current.isActive('link'),
    }),
  })
  const run = () => editor.chain().focus()
  const choices = [
    { name: 'Bold', mark: 'B', isOn: active.bold, act: () => run().toggleBold().run() },
    { name: 'Italic', mark: 'I', isOn: active.italic, act: () => run().toggleItalic().run() },
    {
      name: 'Heading',
      mark: 'H',
      isOn: active.heading,
      act: () => run().toggleHeading({ level: 2 }).run(),
    },
    {
      name: 'List',
      mark: <Icon name="list" />,
      isOn: active.list,
      act: () => run().toggleBulletList().run(),
    },
    { name: 'Link', mark: <Icon name="link" />, isOn: active.link, act: onLink },
  ]

  function makeIssue() {
    const { from, to, $to } = editor.state.selection
    const text = editor.state.doc.textBetween(from, to, ' ').trim()
    onMakeIssue?.(text, $to.depth > 0 ? $to.after(1) : to)
  }

  return (
    <BubbleMenu
      editor={editor}
      pluginKey="selectionMenu"
      shouldShow={({ element, state, view, from, to }) =>
        state.selection instanceof TextSelection &&
        state.doc.textBetween(from, to).trim() !== '' &&
        (view.hasFocus() || element.contains(document.activeElement))
      }
      options={{ placement: 'bottom-start', offset: 8 }}
      className="z-20"
    >
      <div className="flex items-center gap-0.5 rounded-[10px] border border-line-strong bg-popup p-1 shadow-2xl shadow-black/60">
        {onMakeIssue && (
          <Button look="main" onClick={makeIssue}>
            <Icon name="plus" />
            Make issue
          </Button>
        )}
        {choices.map(({ name, mark, isOn, act }) => (
          <Button
            key={name}
            look="bare"
            size="icon"
            aria-label={name}
            aria-pressed={isOn}
            title={name}
            className={isOn ? 'bg-chip text-ink' : ''}
            onClick={act}
          >
            {mark}
          </Button>
        ))}
      </div>
    </BubbleMenu>
  )
}
