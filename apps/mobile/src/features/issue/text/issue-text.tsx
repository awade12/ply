import { Pressable } from 'react-native'
import { RowList } from '../../../shared/writing/editor/row-list.tsx'
import type { Editor } from '../../../shared/writing/editor/use-rows.ts'
import { addRow } from '../../../shared/writing/rows/change/change-rows.ts'
import { canWrite } from '../../../shared/writing/rows/row-text.ts'

const usualHint = 'Add details, or type / for more'

type IssueTextProps = { editor: Editor; hint?: string }

export function IssueText({ editor, hint = usualHint }: IssueTextProps) {
  const last = editor.rows.at(-1)
  return (
    <>
      <RowList editor={editor} hint={hint} />
      {last && !canWrite(last) && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Write at the end"
          onPress={() => editor.change(addRow)}
          className="h-12"
        />
      )}
    </>
  )
}
