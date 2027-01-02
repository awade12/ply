// A field can't tell a tap on a link from a tap on a word. So a line with links is plain text until someone writes in it:
// a tap on a link opens it, and a tap anywhere else puts the cursor close to the finger.
import { useRef } from 'react'
import { useWork } from '../../../data/work.tsx'
import { Words } from '../../../text/words.tsx'
import { openLink } from '../../open-link.ts'
import { findPlace, type Line } from '../../rows/find-place.ts'
import { readRuns } from '../../rows/row-text.ts'
import type { Row } from '../../rows/rows.ts'
import type { Editor } from '../use-rows.ts'
import { RowWords } from './row-words.tsx'

type LinkedRowProps = { row: Row; editor: Editor; className: string }

export function LinkedRow({ row: { id, block }, editor, className }: LinkedRowProps) {
  const { session } = useWork()
  const lines = useRef<readonly Line[]>([])
  return (
    <Words
      className={className}
      onTextLayout={({ nativeEvent }) => {
        lines.current = nativeEvent.lines
      }}
      onPress={({ nativeEvent: { locationX, locationY } }) => {
        const place = findPlace(lines.current, locationX, locationY)
        editor.change((rows) => ({ rows, focus: { id, place } }))
      }}
    >
      <RowWords runs={readRuns(block)} onOpen={(address) => openLink(address, session.address)} />
    </Words>
  )
}
