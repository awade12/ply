import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { motion } from 'motion/react'
import { ApiError } from '../../../shared/api/client.ts'
import { cascade, rise } from '../../../shared/motion/transitions.ts'
import { EntryPage } from '../../../shared/page/entry-page.tsx'
import { Button } from '../../../shared/ui/button.tsx'
import { useSignOut } from '../use-sign-out.ts'
import { inviteQuery, useAcceptInvite } from './invite-queries.ts'

type JoinPageProps = { inviteId: string; email: string }

const canUseAnotherEmail = (error: Error) => error instanceof ApiError && error.status === 403

function describeProblem(error: Error | null) {
  if (error && canUseAnotherEmail(error)) return 'This invite is for another email'
  return "This invite didn't open"
}

export function JoinPage({ inviteId, email }: JoinPageProps) {
  const { data: invite, error } = useQuery(inviteQuery(inviteId))
  const accept = useAcceptInvite(inviteId)
  const signOut = useSignOut({ invite: inviteId })
  if (!invite && !error) return null

  return (
    <EntryPage>
      <motion.div variants={cascade} initial="hidden" animate="shown" className="mt-6">
        <motion.h1 variants={rise} className="text-title font-semibold text-balance wrap-anywhere">
          {invite ? `Join ${invite.workspaceName}` : describeProblem(error)}
        </motion.h1>
        <motion.p
          variants={rise}
          className="mt-1.5 text-[15px] leading-6 font-normal wrap-anywhere text-ink-soft"
        >
          {invite
            ? `${invite.inviterName} invited you${invite.role === 'member' ? '' : ` as an ${invite.role}`}. You'll see its issues, projects and docs, and people can pass you work.`
            : error?.message}
        </motion.p>
        <motion.div variants={rise} className="mt-7 flex flex-wrap items-center gap-2.5">
          {invite && (
            <Button
              look="main"
              size="large"
              disabled={accept.isPending || accept.isSuccess}
              onClick={() => accept.mutate()}
            >
              Join
            </Button>
          )}
          {error && canUseAnotherEmail(error) && (
            <Button size="large" onClick={signOut}>
              Use another email
            </Button>
          )}
          {error && (
            <Link to="/" className="px-2 text-sm text-ink underline-offset-4 hover:underline">
              Go to Ply
            </Link>
          )}
        </motion.div>
        <motion.p
          variants={rise}
          className="mt-7 leading-5 font-normal wrap-anywhere text-ink-muted"
        >
          Signed in as {email}.
        </motion.p>
        {accept.error && (
          <p role="alert" className="mt-3 text-danger">
            {accept.error.message}
          </p>
        )}
      </motion.div>
    </EntryPage>
  )
}
