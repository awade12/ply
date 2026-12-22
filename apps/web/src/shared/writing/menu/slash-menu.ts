import { Extension, type Range } from '@tiptap/core'
import { Suggestion } from '@tiptap/suggestion'
import { renderMenu, slashKey } from './render-menu.ts'
import { findChoices, type SlashAction, type SlashChoice } from './slash-choices.ts'
import { SlashList } from './slash-list.tsx'

type Choose = (action: SlashAction, typed?: Range) => void

export const createSlashMenu = (choose: Choose, hasIssues = false) =>
  Extension.create({
    name: 'slashMenu',
    addKeyboardShortcuts() {
      return {
        'Mod-k': ({ editor }) => {
          if (editor.state.selection.empty && !editor.isActive('link')) return false
          choose('link')
          return true
        },
      }
    },
    addProseMirrorPlugins() {
      return [
        Suggestion<SlashChoice, SlashChoice>({
          editor: this.editor,
          pluginKey: slashKey,
          char: '/',
          offset: { mainAxis: 8 },
          items: ({ query }) => findChoices(query, hasIssues),
          allow: ({ state }) => !state.selection.$from.parent.type.spec.code,
          command: ({ range, props }) => choose(props.action, range),
          render: renderMenu(SlashList),
        }),
      ]
    },
  })
