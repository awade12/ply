import type { InferResponseType } from 'hono/client'
import { type ReactNode, useState } from 'react'
import type { api } from '../../../../shared/api/client.ts'
import { Avatar } from '../../../../shared/ui/avatar.tsx'
import { Button } from '../../../../shared/ui/button.tsx'
import type { IssueContext } from '../../../issue/data/issue-context.ts'
import type { useMemberChanges } from './member-queries.ts'
import { nameRole, RoleMenu } from './role-menu.tsx'
import { nameTeams, TeamsMenu } from './teams-menu.tsx'

type Member = InferResponseType<
  (typeof api.workspaces)[':organizationId']['members']['$get'],
  200
>[number]

type MemberRowProps = {
  member: Member
  context: IssueContext
  changes: ReturnType<typeof useMemberChanges>
}

const canSee = (teamIds: string[] | null, { id }: { id: string }) => teamIds?.includes(id) ?? true

export function MemberRow({ member, context, changes }: MemberRowProps) {
  const { id, name, email, role, teamIds } = member
  const { workspace, userId } = context
  const { changeRole, changeTeams, remove } = changes
  const { teams } = workspace
  const [isRemoving, setIsRemoving] = useState(false)
  const [wanted, setWanted] = useState<string[]>()
  const isYou = id === userId
  const isOwner = workspace.role === 'owner'
  const canChange = isOwner || (workspace.role === 'admin' && role !== 'owner')
  const isBusy = changeRole.isPending || changeTeams.isPending || remove.isPending

  function chooseTeams(chosen: string[] | null) {
    const isLosing = chosen && teams.some((team) => canSee(teamIds, team) && !canSee(chosen, team))
    if (isLosing) setWanted(chosen)
    else changeTeams.mutate({ userId: id, teamIds: chosen })
  }

  return (
    <li>
      <div className="flex min-h-13 items-center gap-3.5">
        <Avatar person={{ id, name }} size="large" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm">
            {name}
            {isYou && <span className="ml-2 font-normal text-ink-muted">You</span>}
          </p>
          <p className="truncate font-normal text-ink-muted">{email}</p>
        </div>
        {canChange ? (
          <div className="flex max-w-3/5 min-w-0 justify-end">
            {role === 'member' && teams.length > 1 && (
              <TeamsMenu
                label={`Teams ${name} sees`}
                teams={teams}
                value={wanted ?? teamIds}
                isDisabled={isBusy}
                onChoose={chooseTeams}
              />
            )}
            <RoleMenu
              label={`${name}'s role`}
              role={role}
              canGiveOwner={isOwner}
              className="-mr-3"
              isDisabled={isBusy}
              onChoose={(next) => changeRole.mutate({ userId: id, role: next })}
              onRemove={isYou ? undefined : () => setIsRemoving(true)}
            />
          </div>
        ) : (
          <span className="font-normal text-ink-soft">{nameRole(role)}</span>
        )}
      </div>
      {wanted && (
        <MemberQuestion
          text={`${name} will only see ${nameTeams(teams, wanted)}, and no workspace notes. Open issues they and their agents hold in other teams go back to nobody.`}
          yes={
            <Button
              look="main"
              disabled={isBusy}
              onClick={() =>
                changeTeams.mutate(
                  { userId: id, teamIds: wanted },
                  { onSettled: () => setWanted(undefined) },
                )
              }
            >
              Save
            </Button>
          }
          no="Cancel"
          onNo={() => setWanted(undefined)}
        />
      )}
      {isRemoving && (
        <MemberQuestion
          text={`${name} loses access right away. Their open issues go back to nobody, and their keys, apps and agents are disconnected.`}
          yes={
            <Button
              className="min-w-0 text-danger!"
              disabled={isBusy}
              onClick={() => remove.mutate(id, { onError: () => setIsRemoving(false) })}
            >
              <span className="truncate">Remove {name}</span>
            </Button>
          }
          no="Keep them"
          onNo={() => setIsRemoving(false)}
        />
      )}
    </li>
  )
}

type MemberQuestionProps = { text: string; yes: ReactNode; no: string; onNo: () => void }

const MemberQuestion = ({ text, yes, no, onNo }: MemberQuestionProps) => (
  <div className="mb-3 pl-11.5">
    <p className="leading-5 font-normal wrap-anywhere text-ink-soft">{text}</p>
    <div className="mt-2 flex gap-2">
      {yes}
      <Button look="bare" className="shrink-0" onClick={onNo}>
        {no}
      </Button>
    </div>
  </div>
)
