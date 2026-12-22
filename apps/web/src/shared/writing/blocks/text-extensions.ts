import type { Extensions } from '@tiptap/core'
import { TaskItem, TaskList } from '@tiptap/extension-list'
import { StarterKit } from '@tiptap/starter-kit'
import { PersonMention } from '../mention/person-mention.ts'
import { ImageBlock } from './image-block.tsx'

export const textExtensions: Extensions = [
  StarterKit.configure({ heading: { levels: [1, 2, 3] }, link: { openOnClick: false } }),
  TaskList,
  TaskItem.configure({ nested: true }),
  ImageBlock,
]

export const markdownExtensions: Extensions = [...textExtensions, PersonMention]
