import { Button } from '../../../shared/button/button.tsx'
import { DueSheet } from '../../../shared/choice/due-sheet.tsx'
import {
  chooseLabel,
  choosePerson,
  chooseTeam,
  priorityChoices,
} from '../../../shared/choice/issue-choices.tsx'
import { useWork } from '../../../shared/data/work.tsx'
import { ChoiceSheet } from '../../../shared/sheet/choice-sheet.tsx'
import { Words } from '../../../shared/text/words.tsx'
import type { NewIssue } from '../use-new-issue.ts'
import type { OpenChoice } from './choice-bar.tsx'

type ChoiceSheetsProps = { issue: NewIssue; open?: OpenChoice; onClose: () => void }

export function ChoiceSheets({ issue, open, onClose }: ChoiceSheetsProps) {
  const { workspace } = useWork()
  const { team, people, draft, change, changeTeam } = issue
  const { holderId, priority, dueOn, labelIds } = draft
  const closing =
    <Value,>(act: (value: Value) => void) =>
    (value: Value) => {
      act(value)
      onClose()
    }
  return (
    <>
      <ChoiceSheet
        title="Teams"
        isOpen={open === 'team'}
        choices={chooseTeam(workspace.teams)}
        selected={team ? [team.id] : []}
        onChoose={closing(changeTeam)}
        onClose={onClose}
      />
      <ChoiceSheet
        title="Whose move is it?"
        isOpen={open === 'holder'}
        choices={choosePerson(people)}
        selected={[holderId]}
        onChoose={closing((next) => change({ holderId: next }))}
        onClose={onClose}
      />
      <ChoiceSheet
        title="Priority"
        isOpen={open === 'priority'}
        choices={priorityChoices}
        selected={[priority]}
        onChoose={closing((next) => change({ priority: next }))}
        onClose={onClose}
      />
      <DueSheet
        isOpen={open === 'due'}
        dueOn={dueOn}
        onChange={(next) => change({ dueOn: next })}
        onClose={onClose}
      />
      <ChoiceSheet
        title="Labels"
        isOpen={open === 'labels'}
        choices={chooseLabel(workspace.labels)}
        selected={labelIds}
        onChoose={(id) =>
          change({
            labelIds: labelIds.includes(id)
              ? labelIds.filter((one) => one !== id)
              : [...labelIds, id],
          })
        }
        onClose={onClose}
      >
        {workspace.labels.length === 0 && (
          <Words className="px-6 pb-3 text-[17px] leading-[26px] text-ink-soft">
            There are no labels yet. Make them in the browser.
          </Words>
        )}
        <Button look="raised" className="mx-5 mt-3" onPress={onClose}>
          Done
        </Button>
      </ChoiceSheet>
    </>
  )
}
