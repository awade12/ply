import { useQuery } from '@tanstack/react-query'
import { findTeamOf, type Project } from '@tracker/client'
import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Keyboard, SectionList, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { RoundButton } from '../../shared/button/round-button.tsx'
import { projectIssuesQuery } from '../../shared/data/queries.ts'
import { useWork } from '../../shared/data/work.tsx'
import { ProgressBlocks } from '../../shared/look/progress-blocks.tsx'
import { PageTop, pageTopHeight } from '../../shared/page/page-top.tsx'
import { EmptyPage } from '../../shared/surface/empty-page.tsx'
import { PullToReload } from '../../shared/surface/pull-to-reload.tsx'
import { useScrollEdges } from '../../shared/surface/use-scroll-edges.ts'
import { EditableField } from '../../shared/text/editable-field.tsx'
import { Words } from '../../shared/text/words.tsx'
import { IssueRow } from '../issue/issue-row.tsx'
import { MorePlaces } from '../issue/parts/more-places.tsx'
import { GroupTitle, groupIssues } from '../work/issue-groups.tsx'
import { ProjectDocs } from './parts/project-docs.tsx'
import { ProjectFacts } from './parts/project-facts.tsx'
import { WhoseMove } from './parts/whose-move.tsx'
import { useChangeProject, useProjects } from './use-projects.ts'

const maxName = 80
const maxSummary = 500

export function ProjectScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { data: projects, error, refetch } = useProjects()
  const project = projects?.find((one) => one.id === id)
  if (project) return <ProjectPage key={id} project={project} onReload={refetch} />
  if (!projects && !error) return <EmptyPage />
  return (
    <EmptyPage
      title="Can't open this project"
      text="It may be deleted, or for teams you can’t see."
      action="Go back"
      onAction={() => router.back()}
    />
  )
}

type ProjectPageProps = { project: Project; onReload: () => Promise<unknown> }

function ProjectPage({ project, onReload }: ProjectPageProps) {
  const { id, name, summary } = project
  const { top } = useSafeAreaInsets()
  const { api, workspace, userId } = useWork()
  const { above, follow } = useScrollEdges()
  const { data: issues = [], error, refetch } = useQuery(projectIssuesQuery(api, id))
  const change = useChangeProject(id)
  const [isWriting, setIsWriting] = useState(false)
  const [isMoreOpen, setIsMoreOpen] = useState(false)
  return (
    <View className="flex-1 bg-canvas">
      <SectionList
        {...follow}
        contentContainerStyle={{ paddingTop: top + pageTopHeight }}
        contentContainerClassName="pb-24"
        sections={groupIssues(issues)}
        keyExtractor={(issue) => issue.id}
        stickySectionHeadersEnabled={false}
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <PullToReload
            progressViewOffset={top + 54}
            onReload={() => Promise.all([onReload(), refetch()])}
          />
        }
        ListHeaderComponent={
          <View className="pb-4">
            <View className="px-6">
              <EditableField
                label="Name"
                isRequired
                maxLength={maxName}
                value={name}
                onSave={(next) => change.mutate({ name: next })}
                onWriting={setIsWriting}
                className="font-title text-[28px] leading-[34px] font-semibold tracking-[-0.56px] text-ink"
              />
              <EditableField
                label="Summary"
                hint="What will be different when it's done?"
                maxLength={maxSummary}
                value={summary}
                onSave={(next) => change.mutate({ summary: next })}
                onWriting={setIsWriting}
                className="mt-1.5 font-sans text-[17px] leading-[26px] tracking-[0px] text-ink-soft"
              />
              <ProjectFacts project={project} />
              <View className="pt-6">
                <ProgressBlocks {...project} />
              </View>
            </View>
            <WhoseMove issues={issues} />
            <ProjectDocs projectId={id} />
            {error && (
              <Words className="px-6 pt-8 text-[17px] leading-[26px] text-ink-soft">
                {error.message}
              </Words>
            )}
          </View>
        }
        renderSectionHeader={({ section: { status, data } }) => (
          <GroupTitle status={status} count={data.length} />
        )}
        renderItem={({ item }) => (
          <IssueRow issue={item} code={findTeamOf({ workspace, userId }, item).code} />
        )}
      />
      <PageTop
        title=""
        above={above}
        right={
          <RoundButton
            icon={isWriting ? 'check' : 'more'}
            label={isWriting ? 'Done' : 'More'}
            isMain={isWriting}
            onPress={() => (isWriting ? Keyboard.dismiss() : setIsMoreOpen(true))}
          />
        }
      />
      <MorePlaces
        title="This project"
        path={`/${workspace.slug}/projects/${id}`}
        about={{ name, words: `the project “${name}”` }}
        isOpen={isMoreOpen}
        onClose={() => setIsMoreOpen(false)}
      />
    </View>
  )
}
