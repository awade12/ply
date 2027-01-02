import {
  describeDue,
  type Issue,
  isLate,
  priorityLabels,
  statusLabels,
  tagColors,
} from '@tracker/client'
import { useState } from 'react'
import { View } from 'react-native'
import { DueSheet } from '../../../shared/choice/due-sheet.tsx'
import { Fact } from '../../../shared/choice/fact.tsx'
import {
  chooseCycle,
  priorityChoices,
  statusChoices,
} from '../../../shared/choice/issue-choices.tsx'
import { useChangeIssue } from '../../../shared/data/use-change-issue.ts'
import { useWork } from '../../../shared/data/work.tsx'
import { Icon } from '../../../shared/mark/icon.tsx'
import { PriorityMark, StatusMark } from '../../../shared/mark/issue-marks.tsx'
import { ChoiceSheet } from '../../../shared/sheet/choice-sheet.tsx'
import { Words } from '../../../shared/text/words.tsx'
import { useCycles } from '../../cycle/use-cycles.ts'

export function FactsRow({ issue }: { issue: Issue }) {
  const { workspace } = useWork()
  const change = useChangeIssue()
  const { cycle } = useCycles(workspace.teams.find(({ id }) => id === issue.teamId))
  const [open, setOpen] = useState<'status' | 'priority' | 'due' | 'cycle'>()
  const { id: issueId, status, priority, dueOn, labelIds } = issue
  const labels = workspace.labels.filter(({ id }) => labelIds.includes(id))
  const close = () => setOpen(undefined)
  return (
    <>
      <View className="flex-row flex-wrap items-center gap-x-4.5 pt-2.5">
        <Fact name="Status" text={statusLabels[status]} onPress={() => setOpen('status')}>
          <StatusMark status={status} size="size-4.5" />
        </Fact>
        <Fact name="Priority" text={priorityLabels[priority]} onPress={() => setOpen('priority')}>
          <PriorityMark priority={priority} className="size-4.5" />
        </Fact>
        <Fact
          name="Due"
          text={dueOn ? describeDue(dueOn) : 'No date'}
          tone={isLate(issue) ? 'text-urgent' : undefined}
          onPress={() => setOpen('due')}
        >
          <Icon name="calendar" className="size-4.5 text-ink-soft" />
        </Fact>
        {cycle && (
          <Fact
            name="Cycle"
            text={issue.cycleId === cycle.id ? `Cycle ${cycle.number}` : 'No cycle'}
            onPress={() => setOpen('cycle')}
          >
            <Icon name="cycle" className="size-4.5 text-ink-soft" />
          </Fact>
        )}
        {labels.map(({ id, name, color }) => (
          <View key={id} className="min-h-9 max-w-full flex-row items-center gap-1.5">
            <View className={`size-2.5 rounded-full ${tagColors[color]}`} />
            <Words numberOfLines={1} className="shrink text-[15px] leading-5 text-ink-soft">
              {name}
            </Words>
          </View>
        ))}
      </View>
      <ChoiceSheet
        title="Status"
        isOpen={open === 'status'}
        choices={statusChoices}
        selected={[status]}
        onClose={close}
        onChoose={(next) => {
          change.mutate({ issueId, change: { status: next } })
          close()
        }}
      />
      <ChoiceSheet
        title="Priority"
        isOpen={open === 'priority'}
        choices={priorityChoices}
        selected={[priority]}
        onClose={close}
        onChoose={(next) => {
          change.mutate({ issueId, change: { priority: next } })
          close()
        }}
      />
      {cycle && (
        <ChoiceSheet
          title="Cycle"
          isOpen={open === 'cycle'}
          choices={chooseCycle(cycle)}
          selected={[issue.cycleId]}
          onClose={close}
          onChoose={(next) => {
            change.mutate({ issueId, change: { cycleId: next } })
            close()
          }}
        />
      )}
      <DueSheet
        isOpen={open === 'due'}
        dueOn={dueOn}
        onClose={close}
        onChange={(next) => change.mutate({ issueId, change: { dueOn: next } })}
      />
    </>
  )
}
