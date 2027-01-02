import { useQuery } from '@tanstack/react-query'
import { describeMoment, listUnder, type Page } from '@tracker/client'
import { useEffect, useMemo, useState } from 'react'
import { SectionList, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { notesQuery, searchQuery } from '../../../shared/data/queries.ts'
import { useWork } from '../../../shared/data/work.tsx'
import { EmptyPage } from '../../../shared/surface/empty-page.tsx'
import { PullToReload } from '../../../shared/surface/pull-to-reload.tsx'
import { ScrollEdge } from '../../../shared/surface/scroll-edge.tsx'
import { useScrollEdges } from '../../../shared/surface/use-scroll-edges.ts'
import { Words } from '../../../shared/text/words.tsx'
import { useChangeNotes } from '../use-change-notes.ts'
import { NoteRow } from './note-row.tsx'
import { NotesTop } from './notes-top.tsx'

const topHeight = 68
const settleMilliseconds = 150
const none: Page[] = []

type Line = { note: Parameters<typeof NoteRow>[0]['note']; line: string }

const countInside = (count: number) => `${count} ${count === 1 ? 'page' : 'pages'} inside`

function useFoundNotes(words: string) {
  const { api, workspace } = useWork()
  const [settled, setSettled] = useState(words)
  useEffect(() => {
    const timer = setTimeout(() => setSettled(words), settleMilliseconds)
    return () => clearTimeout(timer)
  }, [words])
  return useQuery(searchQuery(api, workspace.id, settled, 'notes'))
}

export function NotesScreen() {
  const { top } = useSafeAreaInsets()
  const { api, workspace } = useWork()
  const { above, follow } = useScrollEdges()
  const [search, setSearch] = useState('')
  const words = search.trim()
  const {
    data: notes,
    error,
    refetch,
  } = useQuery({ ...notesQuery(api, workspace.id), enabled: !workspace.isLimited })
  const found = useFoundNotes(words)
  const { create } = useChangeNotes()

  const sections = useMemo(() => {
    const all = notes ?? none
    const describe = (note: Page): Line => {
      const count = listUnder(all, note.id).length
      return { note, line: count > 0 ? countInside(count) : describeMoment(note.updatedAt) }
    }
    const favorites = all.filter(({ id }) => workspace.sidebar.favorites.includes(id))
    return [
      { title: 'Favorites', data: favorites.map(describe) },
      { title: favorites.length > 0 ? 'All notes' : '', data: listUnder(all, null).map(describe) },
    ].filter(({ data }) => data.length > 0)
  }, [notes, workspace.sidebar.favorites])

  if (workspace.isLimited) {
    return <EmptyPage title="No notes here" text="Notes are for people who see every team." />
  }

  const results = (found.data?.documents ?? []).map((note) => ({
    note,
    line: note.line ?? (note.isBoard ? 'Board' : ''),
  }))
  const shown = words ? [{ title: '', data: results }] : sections
  const isLoaded = words ? Boolean(found.data) : Boolean(notes)
  const problem = (words ? found.error : error)?.message ?? create.error?.message
  const emptyText = words ? `Nothing about “${words}”` : 'Write the first note for your workspace.'
  return (
    <View className="flex-1 bg-canvas">
      <SectionList
        {...follow}
        className="flex-1"
        contentContainerStyle={{ paddingTop: top + topHeight }}
        contentContainerClassName="pb-40"
        sections={shown}
        keyExtractor={({ note: { id } }) => id}
        stickySectionHeadersEnabled={false}
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        refreshControl={<PullToReload progressViewOffset={top + topHeight} onReload={refetch} />}
        renderSectionHeader={({ section: { title } }) =>
          title ? (
            <Words
              accessibilityRole="header"
              className="px-6 pt-5 pb-1 text-sm leading-5 font-medium text-ink-muted"
            >
              {title}
            </Words>
          ) : null
        }
        renderItem={({ item: { note, line } }) => <NoteRow note={note} line={line} />}
        ListFooterComponent={
          problem || (isLoaded && shown.every(({ data }) => data.length === 0)) ? (
            <Words className="px-6 pt-8 text-[17px] leading-[26px] text-ink-soft">
              {problem ?? emptyText}
            </Words>
          ) : undefined
        }
      />
      <ScrollEdge at="top" solid={top + topHeight - 12} shown={above} />
      <View style={{ top: top + 12 }} className="absolute inset-x-0">
        <NotesTop
          search={search}
          isCreating={create.isPending}
          onSearch={setSearch}
          onCreate={() => create.mutate(null)}
        />
      </View>
    </View>
  )
}
