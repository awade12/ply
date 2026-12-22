import { type EditorState, PluginKey } from '@tiptap/pm/state'
import { ReactRenderer } from '@tiptap/react'
import type { SuggestionProps } from '@tiptap/suggestion'
import type { ComponentType } from 'react'
import type { MenuHandle, MenuProps } from './menu-list.tsx'

type MenuState = { active: boolean }

export const slashKey = new PluginKey<MenuState>('slashMenu')
export const mentionKey = new PluginKey<MenuState>('mentionMenu')

export const isMenuOpen = (state: EditorState) =>
  [slashKey, mentionKey].some((key) => key.getState(state)?.active)

export function renderMenu<Item>(List: ComponentType<MenuProps<Item>>) {
  type Props = SuggestionProps<Item, Item>
  const readProps = ({ items, command }: Props) => ({ items, command })
  return () => {
    let list: ReactRenderer<MenuHandle> | undefined
    let unmount: (() => void) | undefined
    return {
      onStart(props: Props) {
        list = new ReactRenderer(List, { props: readProps(props), editor: props.editor })
        list.element.style.zIndex = '30'
        unmount = props.mount(list.element)
      },
      onUpdate: (props: Props) => list?.updateProps(readProps(props)),
      onKeyDown: ({ event }: { event: KeyboardEvent }) => list?.ref?.handleKey(event) ?? false,
      onExit() {
        unmount?.()
        list?.destroy()
        list = undefined
      },
    }
  }
}
