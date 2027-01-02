import { projectStatusLabels } from '@tracker/client'
import type { ProjectStatus } from '@tracker/contract'
import { SectionList, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { PageTop, pageTopHeight } from '../../shared/page/page-top.tsx'
import { PullToReload } from '../../shared/surface/pull-to-reload.tsx'
import { useScrollEdges } from '../../shared/surface/use-scroll-edges.ts'
import { Words } from '../../shared/text/words.tsx'
import { ProjectRow } from './project-row.tsx'
import { useProjects } from './use-projects.ts'

const order: ProjectStatus[] = ['in-progress', 'planned', 'done']

export function ProjectsScreen() {
  const { top } = useSafeAreaInsets()
  const { above, follow } = useScrollEdges()
  const { data: projects, error, refetch } = useProjects()
  const groups = order
    .map((status) => ({
      status,
      data: projects?.filter((project) => project.status === status) ?? [],
    }))
    .filter(({ data }) => data.length > 0)
  return (
    <View className="flex-1 bg-canvas">
      <SectionList
        {...follow}
        contentContainerStyle={{ paddingTop: top + pageTopHeight - 12 }}
        contentContainerClassName="pb-24"
        sections={groups}
        keyExtractor={({ id }) => id}
        stickySectionHeadersEnabled={false}
        showsVerticalScrollIndicator={false}
        refreshControl={<PullToReload progressViewOffset={top + 54} onReload={refetch} />}
        renderSectionHeader={({ section: { status } }) => (
          <Words
            accessibilityRole="header"
            className="px-6 pt-5 pb-1 text-sm leading-5 font-medium text-ink-muted"
          >
            {projectStatusLabels[status]}
          </Words>
        )}
        renderItem={({ item }) => <ProjectRow project={item} />}
        ListEmptyComponent={
          projects || error ? (
            <Words className="px-6 pt-5 text-[17px] leading-[26px] text-ink-soft">
              {error?.message ??
                'A project keeps a bigger piece of work together. Start one in the browser.'}
            </Words>
          ) : undefined
        }
      />
      <PageTop title="Projects" above={above} />
    </View>
  )
}
