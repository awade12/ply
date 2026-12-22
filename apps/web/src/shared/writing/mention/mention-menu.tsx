import { Extension } from '@tiptap/core'
import { Suggestion } from '@tiptap/suggestion'
import { Avatar } from '../../ui/avatar.tsx'
import { MenuList, type MenuProps } from '../menu/menu-list.tsx'
import { mentionKey, renderMenu } from '../menu/render-menu.ts'

export type MentionPerson = { id: string; name: string }

function MentionList(props: MenuProps<MentionPerson>) {
  return (
    <MenuList
      {...props}
      label="Mention someone"
      readKey={({ id }) => id}
      renderItem={(person) => (
        <>
          <Avatar person={person} />
          <span className="truncate">{person.name}</span>
        </>
      )}
    />
  )
}

function findPeople(people: MentionPerson[], query: string) {
  const start = query.toLowerCase()
  return people.filter(({ name }) =>
    name
      .toLowerCase()
      .split(' ')
      .some((word) => word.startsWith(start)),
  )
}

export const createMentionMenu = (listPeople: () => MentionPerson[]) =>
  Extension.create({
    name: 'mentionMenu',
    addProseMirrorPlugins() {
      return [
        Suggestion<MentionPerson, MentionPerson>({
          editor: this.editor,
          pluginKey: mentionKey,
          char: '@',
          offset: { mainAxis: 8 },
          items: ({ query }) => findPeople(listPeople(), query),
          allow: ({ state }) => !state.selection.$from.parent.type.spec.code,
          command: ({ editor, range, props: { id, name } }) => {
            const mention = { type: 'personMention', attrs: { personId: id, name } }
            const content = [mention, { type: 'text', text: ' ' }]
            editor.chain().focus().insertContentAt(range, content).run()
          },
          render: renderMenu(MentionList),
        }),
      ]
    },
  })
