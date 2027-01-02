import { type Cycle, describeDates } from '@tracker/client'
import { View } from 'react-native'
import { Words } from '../../../shared/text/words.tsx'

export function PastCycles({ cycles }: { cycles: Cycle[] }) {
  if (cycles.length === 0) return null
  return (
    <View className="gap-4 px-6 pt-10">
      <Words accessibilityRole="header" className="text-sm leading-5 font-medium text-ink-muted">
        Past cycles
      </Words>
      {cycles.map((cycle) => (
        <View key={cycle.id} accessible className="flex-row items-center gap-4">
          <View className="flex-1">
            <Words className="text-base leading-5.5 font-medium text-ink">
              {`Cycle ${cycle.number}`}
            </Words>
            <Words className="text-[15px] leading-5 text-ink-muted">{describeDates(cycle)}</Words>
          </View>
          <Words className="text-[15px] leading-5 text-ink-soft">
            {`${cycle.doneCount} of ${cycle.issueCount} done`}
          </Words>
        </View>
      ))}
    </View>
  )
}
