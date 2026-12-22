import { useSuspenseQuery } from '@tanstack/react-query'
import type { IssueContext } from '../../issue/data/issue-context.ts'
import { SettingsPage } from '../settings-page.tsx'
import { membersQuery } from '../settings-queries.ts'
import { InviteSection } from './member/invite-section.tsx'
import { useMemberChanges } from './member/member-queries.ts'
import { MemberRow } from './member/member-row.tsx'

export function MembersPage({ context }: { context: IssueContext }) {
  const { workspace } = context
  const { data: members } = useSuspenseQuery(membersQuery(workspace.id))
  const changes = useMemberChanges(workspace.id)
  const count = members.length === 1 ? 'Just you so far.' : `${members.length} people.`
  const canInvite = workspace.role === 'owner' || workspace.role === 'admin'
  return (
    <SettingsPage
      title="Members"
      intro={`${count} Everyone here can be passed work.`}
      error={changes.changeRole.error ?? changes.remove.error}
    >
      <ul className="flex flex-col gap-1">
        {members.map((member) => (
          <MemberRow key={member.id} member={member} context={context} changes={changes} />
        ))}
      </ul>
      {canInvite && <InviteSection workspace={workspace} />}
    </SettingsPage>
  )
}
