import { z } from 'zod'

export const memberRoles = ['member', 'admin', 'owner'] as const

const role = z.enum(memberRoles)

const teamIds = z.array(z.uuid()).min(1, 'Choose at least one team').max(500).nullable()

export type MemberRole = z.infer<typeof role>

export const changeRoleInput = z.object({ role })

export const changeMemberTeamsInput = z.object({ teamIds })

export const sendInviteInput = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email('That is not an email address').max(254)),
  role,
  teamIds: teamIds.default(null),
})

export type SendInviteInput = z.infer<typeof sendInviteInput>
