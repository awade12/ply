// The title and the text are changed right where they are. The panel at the bottom makes room while someone writes.
import type { Issue, IssueDetail } from '@tracker/client'
import { router } from 'expo-router'
import { useState } from 'react'
import { Keyboard, View } from 'react-native'
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { RoundButton } from '../../shared/button/round-button.tsx'
import { useWork } from '../../shared/data/work.tsx'
import { sendPhoto } from '../../shared/picture/photos.ts'
import { PullToReload } from '../../shared/surface/pull-to-reload.tsx'
import { ScrollEdge } from '../../shared/surface/scroll-edge.tsx'
import { useScrollEdges } from '../../shared/surface/use-scroll-edges.ts'
import { Words } from '../../shared/text/words.tsx'
import { WritingTools } from '../../shared/writing/editor/writing-tools.tsx'
import { PassSheet } from '../pass/pass-sheet.tsx'
import { ActivityList } from './activity/activity-list.tsx'
import { CommentSheet } from './activity/comment-sheet.tsx'
import { FactsRow } from './parts/facts-row.tsx'
import { FileList } from './parts/file-list.tsx'
import { LinkedIssues } from './parts/linked-issues.tsx'
import { MorePlaces } from './parts/more-places.tsx'
import { MovePanel } from './parts/move-panel.tsx'
import { IssueText } from './text/issue-text.tsx'
import { IssueTitle } from './text/issue-title.tsx'
import { useIssueRows } from './text/use-issue-rows.ts'

type IssuePageProps = {
  detail: IssueDetail
  name: string
  path: string
  onReload: () => Promise<unknown>
}

export function IssuePage({ detail, name, path, onReload }: IssuePageProps) {
  const { issue, events, files } = detail
  const { api } = useWork()
  const { top } = useSafeAreaInsets()
  const { above, follow } = useScrollEdges()
  const editor = useIssueRows(issue)
  const [panelHeight, setPanelHeight] = useState(0)
  const [passing, setPassing] = useState<Issue>()
  const [hasMenu, setHasMenu] = useState(false)
  const [isNaming, setIsNaming] = useState(false)
  const [isCommenting, setIsCommenting] = useState(false)
  const [isMoreOpen, setIsMoreOpen] = useState(false)
  const isWriting = isNaming || editor.cursor !== undefined

  return (
    <View className="flex-1 bg-canvas">
      <KeyboardAwareScrollView
        {...follow}
        bottomOffset={hasMenu ? 300 : 84}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: top + 74, paddingBottom: panelHeight + 64 }}
        refreshControl={<PullToReload progressViewOffset={top + 54} onReload={onReload} />}
      >
        <View className="px-6">
          <IssueTitle issue={issue} onWriting={setIsNaming} />
          <FactsRow issue={issue} />
        </View>
        <View className="pt-2">
          <IssueText editor={editor} />
        </View>
        <LinkedIssues detail={detail} />
        <FileList files={files} />
        <ActivityList events={events} />
      </KeyboardAwareScrollView>
      <ScrollEdge at="top" solid={top + 48} shown={above} />
      <View
        style={{ top: top + 4 }}
        className="absolute inset-x-4 flex-row items-center justify-between"
      >
        <RoundButton icon="back" label="Back" onPress={() => router.back()} />
        <Words className="text-[15px] leading-5 font-medium text-ink-muted">{name}</Words>
        <RoundButton
          icon={isWriting ? 'check' : 'more'}
          label={isWriting ? 'Done' : 'More'}
          isMain={isWriting}
          onPress={() => (isWriting ? Keyboard.dismiss() : setIsMoreOpen(true))}
        />
      </View>
      {!isWriting && (
        <>
          <ScrollEdge at="bottom" solid={panelHeight} soft={64} />
          <MovePanel
            issue={issue}
            onLayout={setPanelHeight}
            onPass={() => setPassing(issue)}
            onComment={() => setIsCommenting(true)}
          />
        </>
      )}
      <WritingTools
        onMenu={setHasMenu}
        editor={editor}
        takePhotos={(photos) =>
          Promise.all(
            photos.map(async (photo) => ({
              type: 'imageBlock',
              attrs: await sendPhoto(api, { teamId: issue.teamId }, photo),
            })),
          )
        }
      />
      <PassSheet issue={passing} onClose={() => setPassing(undefined)} />
      <CommentSheet
        issueId={issue.id}
        isOpen={isCommenting}
        onClose={() => setIsCommenting(false)}
      />
      <MorePlaces
        title="This issue"
        path={path}
        about={{ name, words: `the issue ${name}` }}
        isOpen={isMoreOpen}
        onClose={() => setIsMoreOpen(false)}
      />
    </View>
  )
}
