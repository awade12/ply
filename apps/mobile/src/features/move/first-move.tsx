import { chooseAction, countDays, describeDays, describePasser, type Move } from '@tracker/client'
import { stripMarkdown } from '@tracker/contract'
import { View } from 'react-native'
import { Button } from '../../shared/button/button.tsx'
import { Press } from '../../shared/button/press.tsx'
import { useChangeIssue } from '../../shared/data/use-change-issue.ts'
import { useWork } from '../../shared/data/work.tsx'
import { Avatar } from '../../shared/mark/who/avatar.tsx'
import { Title, Words } from '../../shared/text/words.tsx'
import { openIssue } from '../issue/open-issue.ts'

export function FirstMove({ move, onPass }: { move: Move; onPass: () => void }) {
  const { issue, teamCode } = move
  const { workspace, userId } = useWork()
  const change = useChangeIssue()
  const passer = workspace.people.find(({ id }) => id === (issue.passerId ?? userId))
  const action = chooseAction(issue)
  const text = issue.nextStep || stripMarkdown(issue.description)

  function act() {
    if (action === 'Start') {
      change.mutate({ issueId: issue.id, change: { status: 'in-progress' } })
    }
    openIssue(teamCode, issue.number)
  }

  return (
    <View className="bg-canvas px-6 py-3">
      <Press label={issue.title} onPress={() => openIssue(teamCode, issue.number)}>
        <View className="flex-row items-center gap-3">
          <Avatar person={passer} />
          <Words
            numberOfLines={1}
            className="flex-1 text-[15px] leading-5 font-medium text-ink-soft"
          >
            {describePasser(passer, userId)}
          </Words>
          {issue.heldSince && (
            <Words className="text-[15px] leading-5 text-ink-muted">
              {describeDays(countDays(issue.heldSince))}
            </Words>
          )}
        </View>
        <Title numberOfLines={4} className="pt-3.5 text-[25px] leading-[31px] tracking-[-0.4px]">
          {issue.title}
        </Title>
        {text !== '' && (
          <Words numberOfLines={4} className="pt-2 text-[17px] leading-[25px] text-ink-soft">
            {text}
          </Words>
        )}
      </Press>
      <View className="flex-row gap-2.5 pt-5">
        <Button look="main" className="flex-1" onPress={act}>
          {action}
        </Button>
        <Button look="quiet" className="flex-1" onPress={onPass}>
          Pass to…
        </Button>
      </View>
    </View>
  )
}
