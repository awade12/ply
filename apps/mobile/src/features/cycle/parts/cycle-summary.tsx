import {
  type Cycle,
  countProgress,
  describeDates,
  describeTimeLeft,
  type Issue,
} from '@tracker/client'
import { useState } from 'react'
import { View } from 'react-native'
import { Button } from '../../../shared/button/button.tsx'
import { ProgressBlocks } from '../../../shared/look/progress-blocks.tsx'
import { Title, Words } from '../../../shared/text/words.tsx'
import { AddIssuesSheet } from './add-issues-sheet.tsx'
import { FinishSheet } from './finish-sheet.tsx'

type CycleSummaryProps = { cycle: Cycle; issues: Issue[]; inCycle: Issue[] }

export function CycleSummary({ cycle, issues, inCycle }: CycleSummaryProps) {
  const [open, setOpen] = useState<'add' | 'finish'>()
  const { text, isOver } = describeTimeLeft(cycle)
  const progress = countProgress(inCycle)
  const close = () => setOpen(undefined)
  return (
    <View className="px-6 pb-2">
      <Title
        className={`text-[34px] leading-10 tracking-[-0.8px] ${isOver ? 'text-stuck' : 'text-ink'}`}
      >
        {text}
      </Title>
      <Words className="pt-1 pb-5 text-base leading-6 text-ink-soft">{describeDates(cycle)}</Words>
      <ProgressBlocks {...progress} />
      <View className="flex-row gap-2.5 pt-6">
        <Button
          look={inCycle.length === 0 ? 'main' : 'quiet'}
          className="flex-1"
          onPress={() => setOpen('add')}
        >
          Add issues
        </Button>
        <Button look="quiet" className="flex-1" onPress={() => setOpen('finish')}>
          Finish cycle
        </Button>
      </View>
      {inCycle.length === 0 && (
        <Words className="pt-5 text-base leading-6 text-ink-soft">
          Choose what the team will work on in this cycle.
        </Words>
      )}
      <AddIssuesSheet cycle={cycle} issues={issues} isOpen={open === 'add'} onClose={close} />
      <FinishSheet
        cycle={cycle}
        leftoverCount={progress.issueCount - progress.doneCount}
        isOpen={open === 'finish'}
        onClose={close}
      />
    </View>
  )
}
