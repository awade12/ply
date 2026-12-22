import { z } from 'zod'

export const memberRoles = ['member', 'admin', 'owner'] as const

const role = z.enum(memberRoles)

export type MemberRole = z.infer<typeof role>

export const changeRoleInput = z.object({ role })

export const sendInviteInput = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email('That is not an email address').max(254)),
  role,
})

export type SendInviteInput = z.infer<typeof sendInviteInput>
