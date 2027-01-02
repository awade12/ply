// Everything that sits on the keyboard while someone writes. `issues` is there only where issues can stand in the text.
import { findChoices } from '@tracker/client'
import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { askForIssue } from '../../../features/create/ask-for-issue.ts'
import { AboveKeyboard } from '../../surface/above-keyboard.tsx'
import { Words } from '../../text/words.tsx'
import { replaceText } from '../rows/change/format-text.ts'
import { findSlash } from '../rows/change/typed-signs.ts'
import { isCode, readText } from '../rows/row-text.ts'
import { IssueSheet } from './tools/issue/issue-sheet.tsx'
import { LinkSheet } from './tools/link-sheet.tsx'
import { SlashList } from './tools/slash-list.tsx'
import { type TakePhotos, useInsert } from './tools/use-insert.ts'
import { WritingBar } from './tools/writing-bar.tsx'
import type { Editor } from './use-rows.ts'

type WritingToolsProps = {
  editor: Editor
  takePhotos: TakePhotos
  issues?: { projectId: string | null }
  onMenu: (isOpen: boolean) => void
}

export function WritingTools({ editor, takePhotos, issues, onMenu }: WritingToolsProps) {
  const { bottom } = useSafeAreaInsets()
  const insert = useInsert(editor, takePhotos, (title, onCreated) =>
    askForIssue({ title, onCreated }),
  )
  const [menuRow, setMenuRow] = useState<number>()
  const { rows, cursor } = editor
  const row = rows.find(({ id }) => id === cursor?.id)
  const canInsert = row && cursor && cursor.start === cursor.end && !isCode(row)
  const typed = canInsert ? findSlash(readText(row.block), cursor.end) : undefined
  const isAsked = canInsert && menuRow === cursor.id
  const choices = typed || isAsked ? findChoices(typed?.query ?? '', issues !== undefined) : []
  const isMenuOpen = choices.length > 0

  useEffect(() => onMenu(isMenuOpen), [isMenuOpen, onMenu])

  function toggleMenu() {
    if (!cursor) return
    if (typed)
      insert.changeBlock(cursor.id, (block) => replaceText(block, typed, ''), {
        start: typed.start,
        end: typed.start,
      })
    setMenuRow(isMenuOpen ? undefined : cursor.id)
  }

  return (
    <>
      <View pointerEvents="box-none" className="absolute inset-x-0 bottom-0">
        <AboveKeyboard>
          <View pointerEvents="box-none" style={{ paddingBottom: bottom + 12 }} className="gap-2.5">
            {insert.isAdding && (
              <Words
                accessibilityLiveRegion="polite"
                className="self-center text-[15px] leading-5 font-medium text-ink-soft"
              >
                Adding your picture…
              </Words>
            )}
            {cursor && isMenuOpen && (
              <SlashList
                choices={choices}
                onChoose={(action) => {
                  setMenuRow(undefined)
                  insert.choose(action, cursor, typed)
                }}
              />
            )}
            {cursor && row && (
              <WritingBar
                editor={editor}
                insert={insert}
                row={row}
                cursor={cursor}
                hasIssues={issues !== undefined}
                isMenuOpen={isMenuOpen}
                onMenu={toggleMenu}
              />
            )}
          </View>
        </AboveKeyboard>
      </View>
      <LinkSheet
        isOpen={insert.sheet?.kind === 'link'}
        address={insert.sheet?.address}
        onSave={insert.saveLink}
        onClose={insert.closeSheet}
      />
      {issues && (
        <IssueSheet
          isOpen={insert.sheet?.kind === 'issue'}
          projectId={issues.projectId}
          onChoose={insert.useIssue}
          onCreate={insert.makeIssue}
          onClose={insert.closeSheet}
        />
      )}
    </>
  )
}
