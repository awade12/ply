// A project's docs offer that project's issues. A note without a project can show any issue in the workspace.
import { useQueries } from '@tanstack/react-query'
import { findTeamOf } from '@tracker/client'
import { useState } from 'react'
import { ScrollView, useWindowDimensions, View } from 'react-native'
import { Press } from '../../../../button/press.tsx'
import { issuesQuery } from '../../../../data/queries.ts'
import { useWork } from '../../../../data/work.tsx'
import { Icon } from '../../../../mark/icon.tsx'
import { StatusMark } from '../../../../mark/issue-marks.tsx'
import { Sheet } from '../../../../sheet/sheet.tsx'
import { Field } from '../../../../text/field.tsx'
import { Words } from '../../../../text/words.tsx'

const maxShown = 8

type IssueSheetProps = {
  isOpen: boolean
  projectId: string | null
  onChoose: (issueId: string) => void
  onCreate: (title: string) => void
  onClose: () => void
}

export function IssueSheet({ isOpen, onClose, ...props }: IssueSheetProps) {
  return (
    <Sheet title="Add an issue" isOpen={isOpen} onClose={onClose}>
      <IssueList {...props} />
    </Sheet>
  )
}

function IssueList({ projectId, onChoose, onCreate }: Omit<IssueSheetProps, 'isOpen' | 'onClose'>) {
  const work = useWork()
  const { height } = useWindowDimensions()
  const [words, setWords] = useState('')
  const title = words.trim()
  const issues = useQueries({
    queries: work.workspace.teams.map(({ id }) => issuesQuery(work.api, id)),
    combine: (results) => results.flatMap(({ data }) => data ?? []),
  })
  const shown = issues
    .filter((issue) => projectId === null || issue.projectId === projectId)
    .map((issue) => ({ issue, name: `${findTeamOf(work, issue).code}-${issue.number}` }))
    .filter(({ issue, name }) =>
      `${name} ${issue.title}`.toLowerCase().includes(title.toLowerCase()),
    )
    .slice(0, maxShown)

  return (
    <>
      <View className="flex-row items-center gap-3.5 px-6 pb-1">
        <Icon name="search" className="size-6 text-ink-muted" />
        <Field
          label="Find an issue"
          autoFocus
          value={words}
          onChangeText={setWords}
          className="h-12 flex-1 font-sans text-[18px] leading-[24px] tracking-[0px] text-ink"
        />
      </View>
      <ScrollView
        alwaysBounceVertical={false}
        keyboardShouldPersistTaps="always"
        showsVerticalScrollIndicator={false}
        style={{ maxHeight: height * 0.3 }}
      >
        {shown.map(({ issue, name }) => (
          <Press
            key={issue.id}
            label={`${name} ${issue.title}`}
            onPress={() => onChoose(issue.id)}
            className="min-h-13 flex-row items-center gap-3.5 px-6 py-2"
          >
            <StatusMark status={issue.status} />
            <Words numberOfLines={1} className="flex-1 text-[17px] leading-6 font-medium text-ink">
              {issue.title}
            </Words>
            <Words className="text-[15px] leading-5 text-ink-muted">{name}</Words>
          </Press>
        ))}
        <Press
          label="Make a new issue"
          onPress={() => onCreate(title)}
          className="min-h-13 flex-row items-center gap-3.5 px-6 py-2"
        >
          <Icon name="plus" className="size-6 text-ink-soft" />
          <Words numberOfLines={1} className="flex-1 text-[17px] leading-6 font-medium text-ink">
            {title ? `Make a new issue called “${title}”` : 'Make a new issue'}
          </Words>
        </Press>
      </ScrollView>
    </>
  )
}
