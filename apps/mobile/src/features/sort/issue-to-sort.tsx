import {
  describeSuggestion,
  formatDay,
  listChoices,
  type SortAnswer,
  statusLabels,
  type Team,
  type UnsortedIssue,
} from '@tracker/client'
import type { SortChoice } from '@tracker/contract'
import * as Haptics from 'expo-haptics'
import { useState } from 'react'
import { ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Button } from '../../shared/button/button.tsx'
import { Press } from '../../shared/button/press.tsx'
import { useWork } from '../../shared/data/work.tsx'
import { pageTopHeight } from '../../shared/page/page-top.tsx'
import { ScrollEdge } from '../../shared/surface/scroll-edge.tsx'
import type { useScrollEdges } from '../../shared/surface/use-scroll-edges.ts'
import { Title, Words } from '../../shared/text/words.tsx'
import { Markdown } from '../../shared/writing/markdown.tsx'
import { openIssue } from '../issue/open-issue.ts'
import { AnswerBar } from './answer/answer-bar.tsx'
import { GiveSheet } from './answer/give-sheet.tsx'

type IssueToSortProps = {
  issue: UnsortedIssue
  team: Team
  hasCycle: boolean
  edges: ReturnType<typeof useScrollEdges>
  onAnswer: (choice: SortChoice) => void
}

export function IssueToSort({ issue, team, hasCycle, edges, onAnswer }: IssueToSortProps) {
  const { top } = useSafeAreaInsets()
  const { workspace, userId } = useWork()
  const [isGiving, setIsGiving] = useState(false)
  const suggested = describeSuggestion(issue, { people: workspace.people, userId, hasCycle })
  const gift = suggested?.choice.answer === 'give' ? suggested.choice : undefined
  const name = `${team.code}-${issue.number}`

  function answer(choice: SortChoice) {
    void Haptics.selectionAsync()
    onAnswer(choice)
  }

  function choose(chosen: SortAnswer) {
    if (chosen === 'give') setIsGiving(true)
    else answer({ answer: chosen })
  }

  return (
    <View className="flex-1">
      <View className="flex-1">
        <ScrollView
          {...edges.follow}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingTop: top + pageTopHeight }}
          contentContainerClassName="px-6 pb-12"
        >
          <Press
            label={`${issue.title}, ${name}`}
            accessibilityHint="Opens the issue"
            onPress={() => openIssue(team.code, issue.number)}
          >
            <Words className="text-[15px] leading-5 text-ink-muted">
              {`${name}, ${statusLabels[issue.status]}, added ${formatDay(new Date(issue.createdAt))}`}
            </Words>
            <Title className="pt-2 text-[28px] leading-[34px] tracking-[-0.56px]">
              {issue.title}
            </Title>
          </Press>
          {issue.parentTitle && (
            <Words className="pt-1.5 text-[15px] leading-5 text-ink-muted">
              {`Part of ${issue.parentTitle}`}
            </Words>
          )}
          {issue.description !== '' && (
            <View className="pt-5">
              <Markdown text={issue.description} tone="text-[17px] leading-[26px] text-ink-soft" />
            </View>
          )}
        </ScrollView>
        <ScrollEdge at="bottom" shown={edges.below} />
      </View>
      <View className="px-6 pt-3">
        {suggested && (
          <View className="pb-5">
            <Words className="text-[17px] leading-6 font-semibold text-ink">
              {suggested.title}
            </Words>
            <Words className="pt-0.5 pb-3.5 text-[15px] leading-5.5 text-ink-muted">
              {suggested.text}
            </Words>
            <Button look="main" onPress={() => answer(suggested.choice)}>
              Agree
            </Button>
          </View>
        )}
        <AnswerBar choices={listChoices(hasCycle, issue.status === 'backlog')} onChoose={choose} />
      </View>
      <GiveSheet
        teamId={team.id}
        suggested={gift}
        hasCycle={hasCycle}
        isOpen={isGiving}
        onGive={(chosen) => answer({ answer: 'give', ...chosen })}
        onClose={() => setIsGiving(false)}
      />
    </View>
  )
}
