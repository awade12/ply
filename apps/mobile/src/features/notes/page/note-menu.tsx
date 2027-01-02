import type { OpenDocument } from '@tracker/client'
import { router } from 'expo-router'
import { Alert, Linking, Share } from 'react-native'
import { useWork } from '../../../shared/data/work.tsx'
import { Icon } from '../../../shared/mark/icon.tsx'
import { ChoiceSheet } from '../../../shared/sheet/choice-sheet.tsx'
import { openAsk } from '../../ask/open-ask.ts'
import { useChangeNotes } from '../use-change-notes.ts'

const slideMilliseconds = 450

export function useNoteAddress({ id, projectId }: OpenDocument) {
  const { session, workspace } = useWork()
  const place = projectId ? `projects/${projectId}/docs` : 'notes'
  return `${session.address}/${workspace.slug}/${place}?doc=${id}`
}

type NoteMenuProps = { note: OpenDocument; title: string; isOpen: boolean; onClose: () => void }

export function NoteMenu({ note, title, isOpen, onClose }: NoteMenuProps) {
  const { create, remove } = useChangeNotes()
  const url = useNoteAddress(note)
  const name = title.trim() || 'Untitled'
  const kind = note.projectId ? 'project doc' : 'note'

  function confirmDelete() {
    Alert.alert(`Delete “${name}”?`, 'It can be brought back in the browser for 30 days.', [
      { text: 'Keep it', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => remove.mutate(note.id, { onSuccess: () => router.back() }),
      },
    ])
  }

  const actions = {
    ask: () => openAsk({ name, words: `the ${kind} “${name}”, whose id is ${note.id}` }),
    add: () => create.mutate(note.id),
    share: () => void Share.share({ url }),
    open: () => void Linking.openURL(url),
    delete: confirmDelete,
  }
  const choices = [
    { value: 'ask' as const, label: 'Ask Ply about it', mark: <Icon name="speech" /> },
    { value: 'add' as const, label: 'Add a page inside', mark: <Icon name="plus" /> },
    { value: 'share' as const, label: 'Share link', mark: <Icon name="link" /> },
    { value: 'open' as const, label: 'Open in the browser', mark: <Icon name="globe" /> },
    { value: 'delete' as const, label: 'Delete', mark: <Icon name="trash" /> },
  ]
  return (
    <ChoiceSheet
      title={name}
      isOpen={isOpen}
      choices={choices.filter(({ value }) => value !== 'add' || !note.projectId)}
      selected={[]}
      onClose={onClose}
      onChoose={(choice) => {
        onClose()
        setTimeout(actions[choice], slideMilliseconds)
      }}
    />
  )
}
