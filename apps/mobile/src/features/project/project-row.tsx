import { describeDistance, type Project } from '@tracker/client'
import { router } from 'expo-router'
import { View } from 'react-native'
import { Press } from '../../shared/button/press.tsx'
import { useWork } from '../../shared/data/work.tsx'
import { ProjectMark } from '../../shared/mark/project-mark.tsx'
import { Avatar } from '../../shared/mark/who/avatar.tsx'
import { Words } from '../../shared/text/words.tsx'

function describeProject({ status, dueOn, doneCount, issueCount }: Project) {
  const progress = issueCount > 0 ? `${doneCount} of ${issueCount} done` : 'No issues yet'
  return dueOn && status !== 'done' ? `${progress}, due ${describeDistance(dueOn)}` : progress
}

export function ProjectRow({ project }: { project: Project }) {
  const { id, name, color, leadId } = project
  const lead = useWork().workspace.people.find((person) => person.id === leadId)
  const line = describeProject(project)
  return (
    <Press
      label={`${name}, ${line}`}
      onPress={() => router.push({ pathname: '/project/[id]', params: { id } })}
      className="min-h-14 flex-row items-center gap-3.5 px-6 py-2"
    >
      <ProjectMark color={color} />
      <View className="flex-1">
        <Words
          numberOfLines={2}
          className="text-[17px] leading-6 font-medium tracking-[-0.2px] text-ink"
        >
          {name}
        </Words>
        <Words className="text-[15px] leading-5 text-ink-muted">{line}</Words>
      </View>
      {lead && <Avatar person={lead} size="small" />}
    </Press>
  )
}
