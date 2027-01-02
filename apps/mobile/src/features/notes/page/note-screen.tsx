import { useQuery } from '@tanstack/react-query'
import { router, useLocalSearchParams } from 'expo-router'
import { noteQuery } from '../../../shared/data/queries.ts'
import { useWork } from '../../../shared/data/work.tsx'
import { EmptyPage } from '../../../shared/surface/empty-page.tsx'
import { NotePage } from './note-page.tsx'

export function NoteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { api } = useWork()
  const { data, error } = useQuery(noteQuery(api, id))
  if (data) return <NotePage key={id} document={data} />
  if (!error) return <EmptyPage />
  return (
    <EmptyPage
      title="Can't open this note"
      text="It may be deleted, or in a project you can’t see."
      action="Go back"
      onAction={() => router.back()}
    />
  )
}
