// The invite is saved even when its email fails, because the link can still be copied and sent by hand.
import { zValidator } from '@hono/zod-validator'
import { sendInviteInput } from '@tracker/contract'
import { Hono } from 'hono'
import { canSendEmail } from '../../account/email/send-email.ts'
import { requireUser } from '../../account/session.ts'
import type { Services } from '../../services.ts'
import { acceptInvite } from './accept-invite.ts'
import { cancelInvite, listInvites, saveInvite } from './change-invites.ts'
import { findInvite } from './find-invite.ts'

const listPath = '/workspaces/:organizationId/invites'

export function createInviteRoutes(services: Services) {
  const { database, environment, sendEmail } = services
  const findLink = (id: string) => new URL(`/join?invite=${id}`, environment.APP_URL).href

  async function emailInvite(to: string, inviter: string, workspace: string, link: string) {
    if (!canSendEmail(environment)) return false
    const subject = `${inviter} invited you to ${workspace} on Ply`
    const text = `${subject}.\n\nJoin here:\n${link}\n\nUse this email address when you sign in. The invite works for 7 days.`
    try {
      await sendEmail({ to, subject, text })
      return true
    } catch (error) {
      console.error('An invite was not emailed', error)
      return false
    }
  }

  return new Hono()
    .use(`${listPath}/*`, requireUser(services))
    .use('/invites/*', requireUser(services))
    .get(listPath, async (context) => {
      const organizationId = context.req.param('organizationId')
      const invites = await listInvites(database, context.var.user.id, organizationId)
      return context.json(invites.map((invite) => ({ ...invite, link: findLink(invite.id) })))
    })
    .post(listPath, zValidator('json', sendInviteInput), async (context) => {
      const input = context.req.valid('json')
      const { id, name } = context.var.user
      const saved = await saveInvite(database, id, context.req.param('organizationId'), input)
      const link = findLink(saved.id)
      const isEmailed = await emailInvite(input.email, name, saved.workspaceName, link)
      return context.json({ link, isEmailed }, 201)
    })
    .delete(`${listPath}/:inviteId`, async (context) => {
      const { organizationId, inviteId } = context.req.param()
      await cancelInvite(database, context.var.user.id, organizationId, inviteId)
      return context.json({ canceled: true })
    })
    .get('/invites/:inviteId', async (context) => {
      const inviteId = context.req.param('inviteId')
      const { workspaceName, inviterName, role } = await findInvite(
        database,
        inviteId,
        context.var.user.id,
      )
      return context.json({ workspaceName, inviterName, role })
    })
    .post('/invites/:inviteId/accept', async (context) => {
      const inviteId = context.req.param('inviteId')
      return context.json(await acceptInvite(database, context.var.user.id, inviteId))
    })
}
