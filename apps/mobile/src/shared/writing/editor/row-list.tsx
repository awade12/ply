import { useMemo } from 'react'
import { View } from 'react-native'
import { readSigns } from '../rows/read-signs.ts'
import { canWrite, readText } from '../rows/row-text.ts'
import { RowView } from './row/row-view.tsx'
import type { Editor } from './use-rows.ts'

const plainSign = { depth: 0, isQuoted: false, isDone: false }

export function RowList({ editor, hint }: { editor: Editor; hint: string }) {
  const { rows, cursor, focus } = editor
  const signs = useMemo(() => readSigns(rows), [rows])
  const isBlank = rows.every((row) => canWrite(row) && readText(row.block) === '')
  return (
    <View className="px-6">
      {rows.map((row, index) => (
        <RowView
          key={row.id}
          row={row}
          sign={signs[index] ?? plainSign}
          editor={editor}
          hint={isBlank && index === 0 ? hint : ''}
          isActive={cursor?.id === row.id || focus?.id === row.id}
          isWriting={cursor !== undefined}
        />
      ))}
    </View>
  )
}
