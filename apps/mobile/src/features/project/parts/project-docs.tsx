import { useQuery } from '@tanstack/react-query'
import { describeEditor, pickDocs } from '@tracker/client'
import { useState } from 'react'
import { View } from 'react-native'
import { Press } from '../../../shared/button/press.tsx'
import { projectDocsQuery } from '../../../shared/data/queries.ts'
import { useWork } from '../../../shared/data/work.tsx'
import { Words } from '../../../shared/text/words.tsx'
import { NoteRow } from '../../notes/list/note-row.tsx'

export function ProjectDocs({ projectId }: { projectId: string }) {
  const { api, workspace } = useWork()
  const { data: docs = [] } = useQuery(projectDocsQuery(api, projectId))
  const [isShowingAll, setIsShowingAll] = useState(false)
  const { title, shown } = pickDocs(docs)
  if (docs.length === 0) return null
  return (
    <View className="pt-8">
      <Words
        accessibilityRole="header"
        className="px-6 pb-1 text-sm leading-5 font-medium text-ink-muted"
      >
        {isShowingAll ? 'Docs' : title}
      </Words>
      {(isShowingAll ? docs : shown).map((doc) => (
        <NoteRow key={doc.id} note={doc} line={describeEditor(doc, workspace.people)} />
      ))}
      {!isShowingAll && docs.length > shown.length && (
        <Press
          label={`Show all ${docs.length} docs`}
          onPress={() => setIsShowingAll(true)}
          className="min-h-11 justify-center px-6"
        >
          <Words className="text-[15px] leading-5 font-medium text-ink-soft">
            {`Show all ${docs.length}`}
          </Words>
        </Press>
      )}
    </View>
  )
}
