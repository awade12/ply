import { EditableText } from '../../../../shared/text/editable-text.tsx'
import { Button } from '../../../../shared/ui/button.tsx'
import { ChoiceMenu } from '../../../../shared/ui/choice-menu.tsx'
import { Icon } from '../../../../shared/ui/icon.tsx'
import type { Team } from '../../../team/workspace-queries.ts'
import { SettingRow, SettingsPage, settingText } from '../../settings-page.tsx'
import { useChangeTeam } from '../../settings-queries.ts'
import { PageSwitch } from './page-switch.tsx'

const never = 'never'
const describeWait = (days: number | null) => (days === null ? 'Never' : `${days} days`)

const stuckChoices = [3, 5, 7, 14, null].map((days) => ({
  value: days === null ? never : String(days),
  label: describeWait(days),
  mark: null,
}))

export function TeamPage({ team }: { team: Team }) {
  const change = useChangeTeam(team.id)
  const saved = { ...team, ...(change.isPending && change.variables) }
  const { hasCycles, hasSort, hasRecap, hasRoadmap } = saved
  return (
    <SettingsPage title={team.name} intro="Set this team up the way it works." error={change.error}>
      <SettingRow label="Name">
        <EditableText
          label="Team name"
          value={team.name}
          maxLength={60}
          isRequired
          onSave={(name) => change.mutate({ name })}
          className={settingText}
        />
      </SettingRow>
      <SettingRow label="Short code" hint="The start of every issue number">
        <p className={`py-1 ${settingText}`}>{team.code}</p>
      </SettingRow>
      <SettingRow label="Stuck after" hint="When someone has held an issue this long, it's marked">
        <ChoiceMenu
          selected={team.stuckAfterDays === null ? never : String(team.stuckAfterDays)}
          choices={stuckChoices}
          onChoose={(value) =>
            change.mutate({ stuckAfterDays: value === never ? null : Number(value) })
          }
          trigger={
            <Button look="bare" className="-ml-3 text-sm font-normal @2xl:-mr-3 @2xl:ml-0">
              {describeWait(team.stuckAfterDays)}
              <Icon name="back" className="-rotate-90 text-ink-muted" />
            </Button>
          }
        />
      </SettingRow>
      <SettingRow label="Cycles" hint="Plan work in rounds of a week or more">
        <PageSwitch
          label="Cycles"
          isOn={hasCycles}
          onChange={(isOn) => change.mutate({ hasCycles: isOn })}
        />
      </SettingRow>
      <SettingRow label="Sort" hint="Go through issues that nobody has">
        <PageSwitch
          label="Sort"
          isOn={hasSort}
          onChange={(isOn) => change.mutate({ hasSort: isOn })}
        />
      </SettingRow>
      <SettingRow label="Recap" hint="Look back at each week, with graphs">
        <PageSwitch
          label="Recap"
          isOn={hasRecap}
          onChange={(isOn) => change.mutate({ hasRecap: isOn })}
        />
      </SettingRow>
      <SettingRow label="Roadmap" hint="Show what comes next, to the team or to everyone">
        <PageSwitch
          label="Roadmap"
          isOn={hasRoadmap}
          onChange={(isOn) => change.mutate({ hasRoadmap: isOn })}
        />
      </SettingRow>
    </SettingsPage>
  )
}
