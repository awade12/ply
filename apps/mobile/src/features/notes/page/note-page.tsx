import type { OpenDocument } from '@tracker/client'
import { router } from 'expo-router'
import { useState } from 'react'
import { Keyboard, Linking, Pressable, View } from 'react-native'
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Button } from '../../../shared/button/button.tsx'
import { RoundButton } from '../../../shared/button/round-button.tsx'
import { useWork } from '../../../shared/data/work.tsx'
import { sendPhoto } from '../../../shared/picture/photos.ts'
import { ScrollEdge } from '../../../shared/surface/scroll-edge.tsx'
import { useScrollEdges } from '../../../shared/surface/use-scroll-edges.ts'
import { Words } from '../../../shared/text/words.tsx'
import { RowList } from '../../../shared/writing/editor/row-list.tsx'
import { WritingTools } from '../../../shared/writing/editor/writing-tools.tsx'
import { addRow } from '../../../shared/writing/rows/change/change-rows.ts'
import { canWrite } from '../../../shared/writing/rows/row-text.ts'
import { NoteLight } from '../look/note-light.tsx'
import { InsideNotes, NoteHeading } from './note-heading.tsx'
import { NoteMenu, useNoteAddress } from './note-menu.tsx'
import { useNote } from './use-note.ts'

const stateWords = {
  saving: 'Saving…',
  failed: 'Saved on this phone for now',
  saved: '',
  conflict: '',
}

export function NotePage({ document }: { document: OpenDocument }) {
  const { top, bottom } = useSafeAreaInsets()
  const { above, follow } = useScrollEdges()
  const { api } = useWork()
  const { editor, title, state, changeTitle } = useNote(document)
  const [isNew] = useState(document.version === 1 && document.title === '' && !document.isBoard)
  const [isNaming, setIsNaming] = useState(false)
  const [hasMenu, setHasMenu] = useState(false)
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const address = useNoteAddress(document)
  const isWriting = isNaming || editor.cursor !== undefined

  function startWriting() {
    const first = editor.rows.find(canWrite)
    editor.change((rows) => (first ? { rows, focus: { id: first.id, place: 0 } } : addRow(rows)))
  }

  return (
    <View className="flex-1 bg-canvas">
      <NoteLight note={document} scrolled={above} />
      <KeyboardAwareScrollView
        {...follow}
        bottomOffset={hasMenu ? 300 : 84}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: top + 74, paddingBottom: bottom + 48 }}
        contentContainerClassName="grow"
      >
        <NoteHeading
          document={document}
          title={title}
          isNew={isNew}
          onChange={changeTitle}
          onNext={startWriting}
          onWriting={setIsNaming}
        />
        {document.isBoard ? (
          <View className="gap-5 px-6 pt-3">
            <Words className="text-[17px] leading-[26px] text-ink-soft">
              This is a board. You can see it and draw on it in the browser.
            </Words>
            <Button look="quiet" onPress={() => void Linking.openURL(address)}>
              Open in the browser
            </Button>
          </View>
        ) : (
          <RowList editor={editor} hint="Write something, or type / for more" />
        )}
        <InsideNotes document={document} />
        {!document.isBoard && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Write at the end"
            onPress={() => editor.change(addRow)}
            className="min-h-60 grow"
          />
        )}
      </KeyboardAwareScrollView>
      <ScrollEdge at="top" solid={top + 48} shown={above} />
      <View
        style={{ top: top + 4 }}
        className="absolute inset-x-4 flex-row items-center justify-between"
      >
        <RoundButton icon="back" label="Back" onPress={() => router.back()} />
        <Words
          accessibilityLiveRegion="polite"
          className="text-[15px] leading-5 font-medium text-ink-muted"
        >
          {stateWords[state]}
        </Words>
        <RoundButton
          icon={isWriting ? 'check' : 'more'}
          label={isWriting ? 'Done' : 'More'}
          isMain={isWriting}
          onPress={() => (isWriting ? Keyboard.dismiss() : setIsMenuOpen(true))}
        />
      </View>
      <WritingTools
        onMenu={setHasMenu}
        editor={editor}
        issues={{ projectId: document.projectId }}
        takePhotos={(photos) =>
          Promise.all(
            photos.map(async (photo) => ({
              type: 'imageBlock',
              attrs: await sendPhoto(api, { documentId: document.id }, photo),
            })),
          )
        }
      />
      <NoteMenu
        note={document}
        title={title}
        isOpen={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
      />
    </View>
  )
}
