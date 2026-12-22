import type { Extensions } from '@tiptap/core'
import { textExtensions } from '../../../../shared/writing/blocks/text-extensions.ts'
import { IssueBlock } from './issue-block.tsx'

export const documentExtensions: Extensions = [...textExtensions, IssueBlock]
