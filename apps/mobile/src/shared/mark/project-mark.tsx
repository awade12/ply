import { tagColors } from '@tracker/client'
import type { ProjectColor } from '@tracker/contract'
import { View } from 'react-native'

export function ProjectMark({ color }: { color: ProjectColor }) {
  return (
    <View className="size-5 items-center justify-center">
      <View className={`size-3 rounded-[3.5px] ${tagColors[color]}`} />
    </View>
  )
}
