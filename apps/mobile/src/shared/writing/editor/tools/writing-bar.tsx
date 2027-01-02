import type { IconName } from '@tracker/client'
import { View } from 'react-native'
import { Press } from '../../../button/press.tsx'
import { useWork } from '../../../data/work.tsx'
import { Icon } from '../../../mark/icon.tsx'
import { Words } from '../../../text/words.tsx'
import { openLink } from '../../open-link.ts'
import { type RowKind, readKind, setKind } from '../../rows/change/change-rows.ts'
import { findLink, hasMark, readSelected, setMark } from '../../rows/change/format-text.ts'
import type { Row } from '../../rows/rows.ts'
import type { Cursor, Editor } from '../use-rows.ts'
import type { Insert } from './use-insert.ts'

const barShadow = '0 12px 32px rgba(0, 0, 0, 0.5)'

const kinds: { kind: RowKind; label: string; icon: IconName }[] = [
  { kind: 'heading', label: 'Heading', icon: 'heading' },
  { kind: 'bulletList', label: 'List', icon: 'list' },
  { kind: 'taskList', label: 'Checklist', icon: 'checklist' },
]
const marks = [
  { type: 'bold', label: 'Bold', sign: 'B', look: 'font-bold' },
  { type: 'italic', label: 'Italic', sign: 'I', look: 'italic' },
  { type: 'strike', label: 'Strikethrough', sign: 'S', look: 'line-through' },
]

type ToolProps = {
  label: string
  isOn?: boolean
  icon?: IconName
  sign?: string
  look?: string
  onPress: () => void
}

function Tool({ label, isOn = false, icon, sign, look = '', onPress }: ToolProps) {
  const tone = isOn ? 'text-ink' : 'text-ink-soft'
  return (
    <Press
      label={label}
      accessibilityState={{ selected: isOn }}
      onPress={onPress}
      className="h-13 w-12 items-center justify-center"
    >
      <View
        className={`size-10 items-center justify-center rounded-full ${isOn ? 'bg-press' : ''}`}
      >
        {icon && <Icon name={icon} className={`size-6 ${tone}`} />}
        {sign && <Words className={`text-[20px] leading-6 ${look} ${tone}`}>{sign}</Words>}
      </View>
    </Press>
  )
}

type WritingBarProps = {
  editor: Editor
  insert: Insert
  row: Row
  cursor: Cursor
  hasIssues: boolean
  isMenuOpen: boolean
  onMenu: () => void
}

export function WritingBar(props: WritingBarProps) {
  const { editor, insert, row, cursor, hasIssues, isMenuOpen, onMenu } = props
  const { session } = useWork()
  const { id, start, end } = cursor
  const kind = readKind(row)
  const isSelecting = start !== end && kind !== undefined
  const link = findLink(row.block, end)
  const title = readSelected(row.block, cursor)

  return (
    <View
      style={{ boxShadow: barShadow }}
      className="h-13 flex-row items-center self-center rounded-full bg-selected px-2"
    >
      {!isSelecting && (
        <Tool
          icon={isMenuOpen ? 'close' : 'plus'}
          label={isMenuOpen ? 'Close the list' : 'Add to the text'}
          onPress={onMenu}
        />
      )}
      {isSelecting &&
        marks.map(({ type, label, sign, look }) => {
          const isOn = hasMark(row.block, cursor, type)
          return (
            <Tool
              key={type}
              label={label}
              sign={sign}
              look={look}
              isOn={isOn}
              onPress={() =>
                insert.changeBlock(id, (block) => setMark(block, cursor, { type }, !isOn), cursor)
              }
            />
          )
        })}
      {(isSelecting || link) && (
        <Tool
          icon="link"
          label={link ? 'Change link' : 'Link'}
          isOn={link !== undefined}
          onPress={() =>
            insert.openLink(link && start === end ? { id, ...link } : cursor, link?.address)
          }
        />
      )}
      {link && !isSelecting && (
        <Tool
          icon="globe"
          label="Open link"
          onPress={() => openLink(link.address, session.address)}
        />
      )}
      {isSelecting && hasIssues && title !== '' && (
        <Tool icon="issues" label="Make issue" onPress={() => insert.makeIssueFrom(title, id)} />
      )}
      {!isSelecting &&
        kind &&
        kinds.map((each) => (
          <Tool
            key={each.kind}
            label={each.label}
            icon={each.icon}
            isOn={each.kind === kind}
            onPress={() =>
              editor.change((rows) => ({
                rows: setKind(rows, id, each.kind === kind ? 'text' : each.kind),
              }))
            }
          />
        ))}
    </View>
  )
}
