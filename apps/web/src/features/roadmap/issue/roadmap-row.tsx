import { findStage } from '@tracker/contract'
import { useRef } from 'react'
import { PanelButton } from '../../../shared/panel/panel-row.tsx'
import { EditableText } from '../../../shared/text/editable-text.tsx'
import { Icon } from '../../../shared/ui/icon.tsx'
import { PopoverWindow } from '../../../shared/window/popover-window.tsx'
import type { IssueContext } from '../../issue/data/issue-context.ts'
import type { Issue } from '../../issue/data/issue-queries.ts'
import { useChangeIssue } from '../../issue/data/use-change-issue.ts'
import { PageSwitch } from '../../settings/pages/team/page-switch.tsx'
import { stageNames } from '../data/arrange-roadmap.ts'

const fieldLook =
  'w-full rounded-[7px] bg-chip! px-2.5 py-1.5! text-sm leading-5 font-normal text-ink'

export function RoadmapRow({ issue, context }: { issue: Issue; context: IssueContext }) {
  const popup = useRef<HTMLDivElement>(null)
  const { mutate, error } = useChangeIssue()
  const team = context.workspace.teams.find(({ id }) => id === issue.teamId)
  if (!team?.hasRoadmap) return null
  const { isOnRoadmap, roadmapTitle, roadmapText } = issue
  const place = isOnRoadmap ? `Shown under ${stageNames[findStage(issue.status)]}` : 'Not shown'
  const readers = team.isRoadmapPublic ? 'Anyone can read it.' : 'Only your team can read it.'
  return (
    <PopoverWindow
      label="Roadmap"
      firstField={popup}
      className="w-80"
      trigger={
        <PanelButton
          label="Roadmap"
          mark={<Icon name={isOnRoadmap ? 'eye' : 'hide'} className="text-ink-soft" />}
        >
          {place}
        </PanelButton>
      }
    >
      {() => (
        <div ref={popup} tabIndex={-1} className="flex flex-col gap-3 p-3 outline-none">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm leading-6">Show on the roadmap</p>
              <p className="font-normal text-ink-muted">{readers}</p>
            </div>
            <PageSwitch
              label="Show on the roadmap"
              isOn={isOnRoadmap}
              onChange={(isOn) => mutate({ issueId: issue.id, change: { isOnRoadmap: isOn } })}
            />
          </div>
          {isOnRoadmap && (
            <div className="flex flex-col gap-1.5">
              <p className="font-normal text-ink-muted">What people read</p>
              <EditableText
                label="Title on the roadmap"
                value={roadmapTitle ?? ''}
                placeholder={issue.title}
                maxLength={200}
                isOneLine
                onSave={(text) =>
                  mutate({ issueId: issue.id, change: { roadmapTitle: text || null } })
                }
                className={fieldLook}
              />
              <EditableText
                label="Line on the roadmap"
                value={roadmapText ?? ''}
                placeholder="What it means for them, in a line"
                maxLength={300}
                isOneLine
                onSave={(text) =>
                  mutate({ issueId: issue.id, change: { roadmapText: text || null } })
                }
                className={fieldLook}
              />
            </div>
          )}
          <p className="font-normal text-ink-muted">
            It moves by itself when the status changes. The description, comments and people stay
            private.
          </p>
          {error && (
            <p role="alert" className="text-danger">
              {error.message}
            </p>
          )}
        </div>
      )}
    </PopoverWindow>
  )
}
