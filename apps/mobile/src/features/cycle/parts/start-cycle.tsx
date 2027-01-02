import { useState } from 'react'
import { View } from 'react-native'
import { Button } from '../../../shared/button/button.tsx'
import { Press } from '../../../shared/button/press.tsx'
import { Title, Words } from '../../../shared/text/words.tsx'
import { useStartCycle } from '../use-cycles.ts'

const lengths = [1, 2, 3, 4]

export function StartCycle({ teamId, number }: { teamId: string; number: number }) {
  const [weeks, setWeeks] = useState(2)
  const start = useStartCycle(teamId)
  return (
    <View className="px-6 pt-4 pb-8">
      <Title className="text-[34px] leading-10 tracking-[-0.8px]">
        {number === 1 ? 'Start your first cycle' : `Start cycle ${number}`}
      </Title>
      <Words className="pt-2 text-[17px] leading-[26px] text-ink-soft">
        A cycle is a short stretch of time with a set list of issues. It starts today.
      </Words>
      <View accessibilityRole="radiogroup" className="flex-row gap-7 pt-7 pb-6">
        {lengths.map((length) => {
          const isChosen = length === weeks
          return (
            <Press
              key={length}
              label={`${length} ${length === 1 ? 'week' : 'weeks'}`}
              accessibilityRole="radio"
              accessibilityState={{ selected: isChosen }}
              hitSlop={8}
              onPress={() => setWeeks(length)}
              className="min-h-11 justify-center"
            >
              <Words
                className={`text-[17px] leading-6 font-medium ${isChosen ? 'text-ink' : 'text-quiet'}`}
              >
                {isChosen ? `${length} ${length === 1 ? 'week' : 'weeks'}` : length}
              </Words>
            </Press>
          )
        })}
      </View>
      <Button look="main" isDisabled={start.isPending} onPress={() => start.mutate(weeks)}>
        {`Start cycle ${number}`}
      </Button>
      {start.error && (
        <Words className="pt-3 text-[15px] leading-5 text-danger">{start.error.message}</Words>
      )}
    </View>
  )
}
