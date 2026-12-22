import { useState } from 'react'
import { ProjectMark, useProjects } from '../../project/project-tag.tsx'
import { useCreateDocument } from '../data/use-create-document.ts'
import { hasEveryWord } from '../list/match-text.tsx'
import { MenuList } from '../list/menu-list.tsx'
import type { Menu } from '../menu-context.ts'

export function DocStep({ menu, title }: { menu: Menu; title: string }) {
  const [words, setWords] = useState('')
  const projects = useProjects(menu.context.workspace)
  const create = useCreateDocument(menu)
  const rows = projects
    .filter(({ name }) => hasEveryWord(name, words))
    .map(({ id, name, color }) => ({
      id,
      mark: <ProjectMark color={color} />,
      title: name,
      act: () => {
        if (!create.isPending) create.mutate({ projectId: id, title })
      },
    }))
  const emptyMessage = projects.length > 0 ? 'No project has that name.' : 'Make a project first.'
  return (
    <MenuList
      menu={menu}
      label="Choose a project for the doc"
      placeholder="Which project is it for?"
      words={words}
      onWords={setWords}
      groups={[{ rows }]}
      message={create.error?.message ?? (rows.length === 0 ? emptyMessage : undefined)}
      hints={['Enter to make the doc', 'Esc to go back']}
    />
  )
}
