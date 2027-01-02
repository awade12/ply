import { countHeld, type Issue } from '@tracker/client'
import { View } from 'react-native'
import { useWork } from '../../../shared/data/work.tsx'
import { Avatar } from '../../../shared/mark/who/avatar.tsx'
import { Words } from '../../../shared/text/words.tsx'

export function WhoseMove({ issues }: { issues: Issue[] }) {
  const { workspace, userId } = useWork()
  const rows = countHeld(issues, workspace.people)
  if (rows.length === 0) return null
  return (
    <View className="gap-3 px-6 pt-9">
      <Words accessibilityRole="header" className="text-sm leading-5 font-medium text-ink-muted">
        Whose move
      </Words>
      {rows.map(({ person, count }) => {
        const isYou = person?.id === userId
        const tone = isYou ? 'text-accent' : person ? 'text-ink' : 'text-ink-muted'
        return (
          <View key={person?.id ?? 'nobody'} accessible className="flex-row items-center gap-3">
            <Avatar person={person} size="small" />
            <Words numberOfLines={1} className={`flex-1 text-base leading-5.5 font-medium ${tone}`}>
              {isYou ? 'Your move' : (person?.name ?? 'No one yet')}
            </Words>
            <Words className={`text-base leading-5.5 ${tone}`}>{count}</Words>
          </View>
        )
      })}
    </View>
  )
}
