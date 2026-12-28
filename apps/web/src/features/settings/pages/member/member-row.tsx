import type { InferResponseType } from 'hono/client'
import { useState } from 'react'
import type { api } from '../../../../shared/api/client.ts'
import { Avatar } from '../../../../shared/ui/avatar.tsx'
import { Button } from '../../../../shared/ui/button.tsx'
import type { IssueContext } from '../../../issue/data/issue-context.ts'
import type { useMemberChanges } from './member-queries.ts'
import { nameRole, RoleMenu } from './role-menu.tsx'

type Member = InferResponseType<
  (typeof api.workspaces)[':organizationId']['members']['$get'],
  200
>[number]

type MemberRowProps = {
  member: Member
  context: IssueContext
  changes: ReturnType<typeof useMemberChanges>
}

export function MemberRow({ member, context, changes }: MemberRowProps) {
  const { id, name, email, role } = member
  const { workspace, userId } = context
  const { changeRole, remove } = changes
  const [isRemoving, setIsRemoving] = useState(false)
  const isYou = id === userId
  const isOwner = workspace.role === 'owner'
  const canChange = isOwner || (workspace.role === 'admin' && role !== 'owner')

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
          <RoleMenu
            label={`${name}'s role`}
            role={role}
            canGiveOwner={isOwner}
            isDisabled={changeRole.isPending || remove.isPending}
            onChoose={(next) => changeRole.mutate({ userId: id, role: next })}
            onRemove={isYou ? undefined : () => setIsRemoving(true)}
          />
        ) : (
          <span className="font-normal text-ink-soft">{nameRole(role)}</span>
        )}
      </div>
      {isRemoving && (
        <div className="mb-3 pl-11.5">
          <p className="leading-5 font-normal text-ink-soft">
            {name} loses access right away. Their open issues go back to nobody, and their keys,
            apps and agents are disconnected.
          </p>
          <div className="mt-2 flex gap-2">
            <Button
              className="min-w-0 text-danger!"
              disabled={remove.isPending}
              onClick={() => remove.mutate(id, { onError: () => setIsRemoving(false) })}
            >
              <span className="truncate">Remove {name}</span>
            </Button>
            <Button look="bare" className="shrink-0" onClick={() => setIsRemoving(false)}>
              Keep them
            </Button>
          </div>
        </div>
      )}
    </li>
  )
}
