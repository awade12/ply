import { useQuery } from '@tanstack/react-query'
import { describeMoment, listUnder, type OpenDocument, shortenName } from '@tracker/client'
import { View } from 'react-native'
import { notesQuery } from '../../../shared/data/queries.ts'
import { useWork } from '../../../shared/data/work.tsx'
import { Field } from '../../../shared/text/field.tsx'
import { Title, Words } from '../../../shared/text/words.tsx'
import { NoteRow } from '../list/note-row.tsx'
import { NoteMark } from '../look/note-mark.tsx'

const look = 'text-[30px] leading-9 tracking-[-0.7px]'
const maxTitle = 200

type NoteHeadingProps = {
  document: OpenDocument
  title: string
  isNew: boolean
  onChange: (title: string) => void
  onNext: () => void
  onWriting: (isWriting: boolean) => void
}

export function NoteHeading(props: NoteHeadingProps) {
  const { document, title, isNew, onChange, onNext, onWriting } = props
  const { workspace } = useWork()
  const editor = workspace.people.find(({ id }) => id === document.editorId)
  const who = editor ? `${shortenName(editor)} changed this` : 'Changed'
  return (
    <View className="px-6 pb-2">
      <NoteMark note={document} className="size-11" />
      {!document.isBoard ? (
        <Field
          label="Title"
          hint="Untitled"
          autoFocus={isNew}
          multiline
          scrollEnabled={false}
          maxLength={maxTitle}
          value={title}
          onChangeText={(next) => onChange(next.replace(/\n/g, ' '))}
          submitBehavior="submit"
          enterKeyHint="next"
          onSubmitEditing={onNext}
          onFocus={() => onWriting(true)}
          onBlur={() => onWriting(false)}
          className={`mt-4 p-0 font-title font-semibold text-ink ${look}`}
        />
      ) : (
        <Title selectable className={`pt-4 ${look}`}>
          {title || 'Untitled'}
        </Title>
      )}
      <Words className="pt-1.5 text-[15px] leading-5 text-ink-muted">
        {`${who}, ${describeMoment(document.updatedAt)}`}
      </Words>
    </View>
  )
}

export function InsideNotes({ document }: { document: OpenDocument }) {
  const { api, workspace } = useWork()
  const { data: notes = [] } = useQuery({
    ...notesQuery(api, workspace.id),
    enabled: !workspace.isLimited,
  })
  const inside = listUnder(notes, document.id)
  if (inside.length === 0) return null
  return (
    <View className="pt-8">
      <Words className="px-6 pb-1 text-sm leading-5 font-medium text-ink-muted">Inside</Words>
      {inside.map((note) => (
        <NoteRow key={note.id} note={note} />
      ))}
    </View>
  )
}
