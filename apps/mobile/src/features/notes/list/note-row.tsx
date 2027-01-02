import { View } from 'react-native'
import { Press } from '../../../shared/button/press.tsx'
import { Words } from '../../../shared/text/words.tsx'
import { NoteMark } from '../look/note-mark.tsx'
import { openNote } from '../open-note.ts'

type NoteRowProps = {
  note: Parameters<typeof NoteMark>[0]['note'] & { id: string; title: string }
  line?: string
}

export function NoteRow({ note, line }: NoteRowProps) {
  const title = note.title || 'Untitled'
  return (
    <Press
      label={line ? `${title}, ${line}` : title}
      onPress={() => openNote(note.id)}
      className="min-h-14 flex-row items-center gap-3.5 px-6 py-2"
    >
      <NoteMark note={note} className="size-7" />
      <View className="flex-1">
        <Words
          numberOfLines={2}
          className="text-[17px] leading-6 font-medium tracking-[-0.2px] text-ink"
        >
          {title}
        </Words>
        {line !== undefined && line !== '' && (
          <Words numberOfLines={2} className="text-[15px] leading-5 text-ink-muted">
            {line}
          </Words>
        )}
      </View>
    </Press>
  )
}
