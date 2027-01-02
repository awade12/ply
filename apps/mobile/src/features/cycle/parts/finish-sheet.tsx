import { type Cycle, describeLeftovers } from '@tracker/client'
import type { FinishCycleInput } from '@tracker/contract'
import { View } from 'react-native'
import { Button } from '../../../shared/button/button.tsx'
import { Sheet } from '../../../shared/sheet/sheet.tsx'
import { Words } from '../../../shared/text/words.tsx'
import { useFinishCycle } from '../use-cycles.ts'

type FinishSheetProps = {
  cycle: Cycle
  leftoverCount: number
  isOpen: boolean
  onClose: () => void
}

export function FinishSheet({ cycle, leftoverCount, isOpen, onClose }: FinishSheetProps) {
  const finish = useFinishCycle(cycle)
  const { title, text, carry } = describeLeftovers(leftoverCount, cycle)
  const choose = (leftovers: FinishCycleInput['leftovers']) =>
    finish.mutate(leftovers, { onSuccess: onClose })
  return (
    <Sheet title={title} isOpen={isOpen} onClose={onClose}>
      <View className="gap-2.5 px-5">
        <Words className="px-1 pb-3 text-[17px] leading-[26px] text-ink-soft">{text}</Words>
        <Button look="main" isDisabled={finish.isPending} onPress={() => choose('next-cycle')}>
          {carry}
        </Button>
        <Button look="raised" isDisabled={finish.isPending} onPress={() => choose('no-cycle')}>
          Just finish
        </Button>
        {finish.error && (
          <Words className="px-1 text-[15px] leading-5 text-danger">{finish.error.message}</Words>
        )}
      </View>
    </Sheet>
  )
}
