// Puts something new where the cursor was. Sheets and other pages take the keyboard away, so the place is remembered,
// and the cursor comes back once they have left.
import { type SlashAction, shortenAddress } from '@tracker/client'
import { useState } from 'react'
import { Alert } from 'react-native'
import { type Photo, pickPhotos } from '../../../picture/photos.ts'
import { setKind } from '../../rows/change/change-rows.ts'
import { type Range, replaceText, setMark } from '../../rows/change/format-text.ts'
import { placeBelow, placeBlocks } from '../../rows/change/place-block.ts'
import type { Block } from '../../rows/rows.ts'
import type { Cursor, Editor } from '../use-rows.ts'

const leaveMilliseconds = 450

export type TakePhotos = (photos: Photo[]) => Promise<Block[]>
export type OpenSheet = { kind: 'link' | 'issue'; at: Cursor; address?: string }
type StartIssue = (title: string, onCreated: (issueId: string) => void) => void

export function useInsert(editor: Editor, takePhotos: TakePhotos, startIssue: StartIssue) {
  const [sheet, setSheet] = useState<OpenSheet>()
  const [isAdding, setIsAdding] = useState(false)

  const changeBlock = (id: number, change: (block: Block) => Block, focus?: Range) =>
    editor.change((rows) => ({
      rows: rows.map((row) => (row.id === id ? { ...row, block: change(row.block) } : row)),
      focus: focus && { id, place: focus.start, end: focus.end },
    }))

  const focusAfter = (id: number, place: number) =>
    setTimeout(() => editor.change((rows) => ({ rows, focus: { id, place } })), leaveMilliseconds)

  async function addPhotos(id: number) {
    try {
      const photos = await pickPhotos()
      if (photos.length === 0) return
      setIsAdding(true)
      const blocks = await takePhotos(photos)
      if (blocks.length > 0) editor.change((rows) => placeBlocks(rows, id, blocks))
    } catch (error) {
      Alert.alert("That picture wasn't added", error instanceof Error ? error.message : undefined)
    } finally {
      setIsAdding(false)
    }
  }

  const makeIssueBlock = (issueId: string): Block => ({ type: 'issueBlock', attrs: { issueId } })

  const placeIssue = (id: number) => (issueId: string) =>
    editor.change((rows) => ({ rows: placeBlocks(rows, id, [makeIssueBlock(issueId)]).rows }))

  return {
    sheet,
    isAdding,
    changeBlock,
    openLink: (at: Cursor, address?: string) => setSheet({ kind: 'link', at, address }),
    closeSheet() {
      if (sheet) focusAfter(sheet.at.id, sheet.at.end)
      setSheet(undefined)
    },
    choose(action: SlashAction, { id, ...cursor }: Cursor, typed?: Range) {
      if (typed) {
        const place = { start: typed.start, end: typed.start }
        changeBlock(id, (block) => replaceText(block, typed, ''), place)
      }
      const start = typed?.start ?? cursor.start
      const at = { id, start, end: typed ? start : cursor.end }
      const kinds = { heading: 'heading', list: 'bulletList', checklist: 'taskList' } as const
      if (action === 'image') void addPhotos(id)
      else if (action === 'link') setSheet({ kind: 'link', at })
      else if (action === 'existing-issue') setSheet({ kind: 'issue', at })
      else if (action === 'new-issue') startIssue('', placeIssue(id))
      else editor.change((rows) => ({ rows: setKind(rows, id, kinds[action]) }))
    },
    saveLink(address?: string) {
      if (!sheet) return
      const { id, start, end } = sheet.at
      const mark = { type: 'link', attrs: { href: address } }
      const words = address && start === end ? shortenAddress(address) : ''
      changeBlock(id, (block) =>
        words
          ? replaceText(
              replaceText(block, { start, end }, `${words} `),
              { start, end: start + words.length },
              words,
              [mark],
            )
          : setMark(block, { start, end }, mark, address !== undefined),
      )
      focusAfter(id, words ? start + words.length + 1 : end)
      setSheet(undefined)
    },
    useIssue(issueId: string) {
      if (sheet) placeIssue(sheet.at.id)(issueId)
      setSheet(undefined)
    },
    makeIssue(title: string) {
      if (sheet) setTimeout(() => startIssue(title, placeIssue(sheet.at.id)), leaveMilliseconds)
      setSheet(undefined)
    },
    makeIssueFrom: (title: string, id: number) =>
      startIssue(title, (issueId) =>
        editor.change((rows) => ({ rows: placeBelow(rows, id, makeIssueBlock(issueId)) })),
      ),
  }
}

export type Insert = ReturnType<typeof useInsert>
