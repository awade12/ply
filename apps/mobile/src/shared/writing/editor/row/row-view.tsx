// iPhones draw words lower in a field than in plain text, so fields are lifted. Then nothing jumps when a linked line turns
// into a field.
import { memo } from 'react'
import { View } from 'react-native'
import { Press } from '../../../button/press.tsx'
import { Icon } from '../../../mark/icon.tsx'
import { Words } from '../../../text/words.tsx'
import { toggleRow } from '../../rows/change/change-rows.ts'
import { removeBlock } from '../../rows/change/place-block.ts'
import type { RowSign } from '../../rows/read-signs.ts'
import { canWrite, readRuns, readText } from '../../rows/row-text.ts'
import type { Row } from '../../rows/rows.ts'
import type { Editor } from '../use-rows.ts'
import { LinkedRow } from './linked-row.tsx'
import { RowField } from './row-field.tsx'
import { StillBlock } from './still-block.tsx'

const headings: Record<string, string> = {
  '1': 'font-title text-[26px] leading-8 font-semibold tracking-[-0.4px] text-ink',
  '2': 'font-title text-[22px] leading-7 font-semibold tracking-[-0.3px] text-ink',
  '3': 'font-sans text-[18px] leading-[26px] font-semibold tracking-[-0.2px] text-ink',
}
const plain = 'font-sans text-[17px] leading-[26px] tracking-[0px]'

function readTone({ block }: Row, isDone: boolean) {
  if (block.type === 'heading') return headings[String(block.attrs?.level)] ?? headings['3']
  if (block.type === 'codeBlock') return 'font-mono! text-sm leading-5 tracking-[0px] text-ink-soft'
  return `${plain} ${isDone ? 'text-ink-muted line-through' : 'text-ink-soft'}`
}

function readLift({ block }: Row) {
  if (block.type === 'codeBlock') return '-top-[1.6px]'
  if (block.type !== 'heading') return '-top-[2.8px]'
  return block.attrs?.level === 3 ? '-top-[2.3px]' : '-top-[0.5px]'
}

function readGap({ block }: Row, { depth }: RowSign) {
  if (block.type === 'heading') return 'pt-6'
  return depth > 0 ? 'pt-2' : 'pt-3'
}

type TaskBoxProps = { label: string; isDone: boolean; onPress: () => void }

const TaskBox = ({ label, isDone, onPress }: TaskBoxProps) => (
  <Press
    label={label}
    accessibilityRole="checkbox"
    accessibilityState={{ checked: isDone }}
    hitSlop={10}
    onPress={onPress}
    className={`mt-1 size-5.5 items-center justify-center rounded-md border-[1.5px] ${isDone ? 'border-accent bg-accent' : 'border-quiet'}`}
  >
    {isDone && <Icon name="check" weight={1.8} className="size-4 text-accent-ink" />}
  </Press>
)

type RowViewProps = {
  row: Row
  sign: RowSign
  editor: Editor
  hint: string
  isActive: boolean
  isWriting: boolean
}

const hasLink = ({ block }: Row) =>
  readRuns(block).some(({ marks }) => marks.some(({ type }) => type === 'link'))

function PlainRowView({ row, sign, editor, hint, isActive, isWriting }: RowViewProps) {
  const { id, block } = row
  const tone = readTone(row, sign.isDone) ?? plain
  const isBoxed = block.type === 'codeBlock'
  const place = sign.depth > 0 ? { paddingLeft: (sign.depth - 1) * 26 } : undefined
  return (
    <View style={place} className={`flex-row ${readGap(row, sign)}`}>
      {sign.depth > 0 && (
        <View className="w-8.5 shrink-0">
          {sign.task !== undefined ? (
            <TaskBox
              label={readText(block)}
              isDone={sign.task}
              onPress={() => editor.change((rows) => ({ rows: toggleRow(rows, id) }))}
            />
          ) : (
            <Words className={`${plain} text-ink-muted`}>{sign.sign}</Words>
          )}
        </View>
      )}
      <View
        className={`flex-1 ${sign.isQuoted ? 'border-l-2 border-line-strong pl-3.5' : ''} ${isBoxed ? 'rounded-xl bg-raised p-3.5' : ''}`}
      >
        {!canWrite(row) ? (
          <StillBlock
            block={block}
            onRemove={
              isWriting
                ? () => editor.change((rows) => ({ rows: removeBlock(rows, id) }))
                : undefined
            }
          />
        ) : hasLink(row) && !isActive ? (
          <LinkedRow row={row} editor={editor} className={tone} />
        ) : (
          <>
            {hint !== '' && (
              <Words numberOfLines={1} className={`absolute ${plain} text-ink-muted`}>
                {hint}
              </Words>
            )}
            <RowField row={row} editor={editor} className={`${tone} ${readLift(row)}`} />
          </>
        )}
      </View>
    </View>
  )
}

const isSameRow = (one: RowViewProps, other: RowViewProps) =>
  one.row === other.row &&
  one.hint === other.hint &&
  one.isActive === other.isActive &&
  (one.isWriting === other.isWriting || canWrite(other.row)) &&
  JSON.stringify(one.sign) === JSON.stringify(other.sign) &&
  (one.editor.focus === other.editor.focus || other.editor.focus?.id !== other.row.id)

export const RowView = memo(PlainRowView, isSameRow)
