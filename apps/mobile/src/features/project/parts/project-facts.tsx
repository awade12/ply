import {
  describeDue,
  findStatusMark,
  isLate,
  type Project,
  projectStatusLabels,
} from '@tracker/client'
import { projectStatuses } from '@tracker/contract'
import { useState } from 'react'
import { View } from 'react-native'
import { DueSheet } from '../../../shared/choice/due-sheet.tsx'
import { Fact } from '../../../shared/choice/fact.tsx'
import { choosePerson } from '../../../shared/choice/issue-choices.tsx'
import { useWork } from '../../../shared/data/work.tsx'
import { Icon } from '../../../shared/mark/icon.tsx'
import { StatusMark } from '../../../shared/mark/issue-marks.tsx'
import { Avatar } from '../../../shared/mark/who/avatar.tsx'
import { ChoiceSheet } from '../../../shared/sheet/choice-sheet.tsx'
import { useChangeProject } from '../use-projects.ts'

const statusChoices = projectStatuses.map((value) => ({
  value,
  label: projectStatusLabels[value],
  mark: <StatusMark status={findStatusMark(value)} size="size-5.5" />,
}))

export function ProjectFacts({ project }: { project: Project }) {
  const { people } = useWork().workspace
  const change = useChangeProject(project.id)
  const [open, setOpen] = useState<'status' | 'lead' | 'due'>()
  const { status, dueOn, leadId } = project
  const lead = people.find(({ id }) => id === leadId)
  const isOver = isLate({ dueOn, status: findStatusMark(status) })
  const close = () => setOpen(undefined)
  return (
    <>
      <View className="flex-row flex-wrap items-center gap-x-4.5 pt-2.5">
        <Fact name="Status" text={projectStatusLabels[status]} onPress={() => setOpen('status')}>
          <StatusMark status={findStatusMark(status)} size="size-4.5" />
        </Fact>
        <Fact name="Lead" text={lead?.name ?? 'No lead'} onPress={() => setOpen('lead')}>
          {lead ? (
            <Avatar person={lead} size="small" />
          ) : (
            <View className="size-4.5 rounded-full border border-dashed border-quiet" />
          )}
        </Fact>
        <Fact
          name="Due"
          text={dueOn ? describeDue(dueOn) : 'No date'}
          tone={isOver ? 'text-urgent' : undefined}
          onPress={() => setOpen('due')}
        >
          <Icon name="calendar" className="size-4.5 text-ink-soft" />
        </Fact>
      </View>
      <ChoiceSheet
        title="Status"
        isOpen={open === 'status'}
        choices={statusChoices}
        selected={[status]}
        onClose={close}
        onChoose={(next) => {
          change.mutate({ status: next })
          close()
        }}
      />
      <ChoiceSheet
        title="Who leads this?"
        isOpen={open === 'lead'}
        choices={choosePerson(
          people.filter(({ isAgent }) => !isAgent),
          'No lead',
        )}
        selected={[leadId]}
        onClose={close}
        onChoose={(next) => {
          change.mutate({ leadId: next })
          close()
        }}
      />
      <DueSheet
        isOpen={open === 'due'}
        dueOn={dueOn}
        onClose={close}
        onChange={(next) => change.mutate({ dueOn: next })}
      />
    </>
  )
}
