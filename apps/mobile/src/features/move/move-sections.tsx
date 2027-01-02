import { describeBlockers, describeHolder, type Moves } from '@tracker/client'
import type { ReactNode } from 'react'
import Animated, { FadeOut, LinearTransition } from 'react-native-reanimated'
import { useWork } from '../../shared/data/work.tsx'
import { Words } from '../../shared/text/words.tsx'
import { openIssue } from '../issue/open-issue.ts'
import { IssueLine } from './issue-line.tsx'
import { MentionLine } from './mention/mention-line.tsx'

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Animated.View layout={LinearTransition} exiting={FadeOut} className="pt-8">
      <Words
        accessibilityRole="header"
        className="px-6 pb-2 text-sm leading-5 font-medium text-ink-muted"
      >
        {title}
      </Words>
      {children}
    </Animated.View>
  )
}

export function MoveSections({ moves }: { moves: Moves }) {
  const { workspace, userId } = useWork()
  const { mentions, notYet, waiting } = moves
  const you = workspace.people.find(({ id }) => id === userId)
  return (
    <>
      {mentions.length > 0 && (
        <Section title="Mentioned you">
          {mentions.map((mention) => (
            <MentionLine key={mention.commentId} mention={mention} />
          ))}
        </Section>
      )}
      {notYet.length > 0 && (
        <Section title="Yours next">
          {notYet.map(({ issue, teamCode }) => (
            <IssueLine
              key={issue.id}
              person={you}
              title={issue.title}
              note={`Can start after ${describeBlockers(issue)}`}
              onPress={() => openIssue(teamCode, issue.number)}
            />
          ))}
        </Section>
      )}
      {waiting.length > 0 && (
        <Section title="You're waiting on">
          {waiting.map(({ issue, teamCode, stuckAfterDays }) => {
            const holder = workspace.people.find(({ id }) => id === issue.holderId)
            const { text, tone } = describeHolder(issue, { holder, userId, stuckAfterDays })
            return (
              <IssueLine
                key={issue.id}
                person={holder}
                title={issue.title}
                note={text}
                tone={tone === 'text-stuck' ? tone : undefined}
                onPress={() => openIssue(teamCode, issue.number)}
              />
            )
          })}
        </Section>
      )}
    </>
  )
}
