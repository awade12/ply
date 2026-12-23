import { useRef } from 'react'
import { CopyText } from '../../../shared/text/copy-text.tsx'
import { Button } from '../../../shared/ui/button.tsx'
import { Icon } from '../../../shared/ui/icon.tsx'
import { PopoverWindow } from '../../../shared/window/popover-window.tsx'
import { PageSwitch } from '../../settings/pages/team/page-switch.tsx'
import { useChangeTeam } from '../../settings/settings-queries.ts'
import type { Team, Workspace } from '../../team/workspace-queries.ts'

export function PublishMenu({ team, workspace }: { team: Team; workspace: Workspace }) {
  const popup = useRef<HTMLDivElement>(null)
  const change = useChangeTeam(team.id)
  const { isRoadmapPublic } = { ...team, ...(change.isPending && change.variables) }
  const canPublish = workspace.role !== 'member'
  const address = `/roadmap/${workspace.slug}/${team.code.toLowerCase()}`
  return (
    <PopoverWindow
      label="Who can read the roadmap"
      firstField={popup}
      className="w-84"
      trigger={
        <Button look="bare">
          <Icon name={team.isRoadmapPublic ? 'globe' : 'hide'} />
          {team.isRoadmapPublic ? 'Public' : 'Only your team'}
        </Button>
      }
    >
      {() => (
        <div ref={popup} tabIndex={-1} className="flex flex-col gap-3 p-3 outline-none">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm leading-6">Anyone can read it</p>
              <p className="font-normal text-ink-muted">
                They see the titles, the lines you wrote and when things shipped. Descriptions,
                comments and people stay private.
              </p>
            </div>
            {(canPublish || team.isRoadmapPublic) && (
              <PageSwitch
                label="Anyone can read it"
                isOn={isRoadmapPublic}
                onChange={(isOn) => change.mutate({ isRoadmapPublic: isOn })}
              />
            )}
          </div>
          {!canPublish && !team.isRoadmapPublic && (
            <p className="font-normal text-ink-soft">Ask an owner or admin to make it public.</p>
          )}
          {change.error && (
            <p role="alert" className="text-danger">
              {change.error.message}
            </p>
          )}
          {team.isRoadmapPublic && (
            <>
              <CopyText hint="Link to share" text={new URL(address, window.location.origin).href} />
              <a
                href={address}
                target="_blank"
                rel="noreferrer"
                className="self-start text-ink-soft underline-offset-4 hover:text-ink hover:underline"
              >
                Open the page
              </a>
            </>
          )}
        </div>
      )}
    </PopoverWindow>
  )
}
