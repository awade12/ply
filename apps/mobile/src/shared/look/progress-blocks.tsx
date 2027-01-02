import { type Progress, splitProgress } from '@tracker/client'
import { View } from 'react-native'
import { Words } from '../text/words.tsx'

export function ProgressBlocks(progress: Progress) {
  const { parts, blocks } = splitProgress(progress)
  return (
    <View>
      <View accessibilityElementsHidden className="h-2 flex-row gap-[3px]">
        {blocks.length === 0 && <View className="flex-1 rounded-[2px] bg-chip" />}
        {blocks.map(({ key, color }) => (
          <View key={key} className={`flex-1 rounded-[2px] ${color}`} />
        ))}
      </View>
      <View className="flex-row flex-wrap gap-x-4.5 gap-y-1 pt-3">
        {parts.map(({ name, count, color }) => (
          <View key={name} className="flex-row items-center gap-2">
            <View className={`size-2 rounded-[2px] ${color}`} />
            <Words className="text-[15px] leading-5 text-ink-soft">{`${count} ${name}`}</Words>
          </View>
        ))}
      </View>
    </View>
  )
}
