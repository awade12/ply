import { useSuspenseQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { motion } from 'motion/react'
import { useState } from 'react'
import { cascade, rise } from '../../shared/motion/transitions.ts'
import { EntryPage } from '../../shared/page/entry-page.tsx'
import { Button } from '../../shared/ui/button.tsx'
import { WorkspaceLogo } from '../team/avatar/workspace-logo.tsx'
import type { Workspace } from '../team/workspace-queries.ts'
import { appRequestQuery, useAnswerApp } from './connection-queries.ts'

type AllowPageProps = { request: string; email: string; workspaces: Workspace[] }

export function AllowPage({ request, email, workspaces }: AllowPageProps) {
  const { data: app } = useSuspenseQuery(appRequestQuery(request))
  const [organizationId, setOrganizationId] = useState(workspaces[0]?.id ?? '')
  const answer = useAnswerApp()
  const isLocked = answer.isPending || answer.isSuccess

  return (
    <EntryPage>
      <motion.div variants={cascade} initial="hidden" animate="shown" className="mt-6">
        <motion.h1 variants={rise} className="text-title font-semibold text-balance wrap-anywhere">
          Let {app.name} work as you?
        </motion.h1>
        <motion.p
          variants={rise}
          className="mt-1.5 text-[15px] leading-6 font-normal text-ink-soft"
        >
          It can read and change issues, projects, cycles and docs, just like you can. Activity
          shows what it did in your name.
        </motion.p>
        {workspaces.length > 1 && (
          <motion.fieldset variants={rise} className="mt-7">
            <legend className="text-sm">Which workspace?</legend>
            <div className="-mx-2.5 mt-1.5 flex flex-col gap-0.5">
              {workspaces.map(({ id, name, logoId }) => (
                <label
                  key={id}
                  className="flex h-10 items-center gap-3 rounded-lg px-2.5 text-sm transition-colors hover:bg-selected"
                >
                  <input
                    type="radio"
                    name="workspace"
                    className="size-4 accent-ink"
                    checked={id === organizationId}
                    onChange={() => setOrganizationId(id)}
                  />
                  <WorkspaceLogo workspace={{ name, logoId }} />
                  <span className="truncate">{name}</span>
                </label>
              ))}
            </div>
          </motion.fieldset>
        )}
        <motion.div variants={rise} className="mt-7 flex gap-2.5">
          {workspaces.length > 0 ? (
            <Button
              look="main"
              size="large"
              disabled={isLocked}
              onClick={() => answer.mutate({ request, organizationId, isAllowed: true })}
            >
              Allow
            </Button>
          ) : (
            <Link to="/create-team" className="text-sm text-ink underline underline-offset-4">
              Create a team first, then connect again
            </Link>
          )}
          {workspaces.length > 0 && (
            <Button
              look="bare"
              size="large"
              disabled={isLocked}
              onClick={() => answer.mutate({ request, organizationId, isAllowed: false })}
            >
              Cancel
            </Button>
          )}
        </motion.div>
        <motion.p
          variants={rise}
          role="status"
          className="mt-7 leading-5 font-normal text-ink-muted wrap-anywhere"
        >
          {answer.isSuccess
            ? `You can go back to ${app.name} now.`
            : `Signed in as ${email}. Next you go back to ${app.returnsTo}. Only allow this if you just started it yourself.`}
        </motion.p>
        {answer.error && (
          <p role="alert" className="mt-3 text-danger">
            {answer.error.message}
          </p>
        )}
      </motion.div>
    </EntryPage>
  )
}
