import { useQuery } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'motion/react'
import { type ReactNode, useState } from 'react'
import { cascade, rise } from '../../shared/motion/transitions.ts'
import { EntryPage } from '../../shared/page/entry-page.tsx'
import { Button } from '../../shared/ui/button.tsx'
import { EmailForm, type SentLink } from './email-form.tsx'
import { findReturnPath, type ReturnSearch } from './return/return-path.ts'
import { OtherWays } from './ways/other-ways.tsx'
import { signInOptionsQuery } from './ways/sign-in-options.ts'

type AuthPageProps = {
  title: string
  subtitle: string
  mode: 'sign-in' | 'sign-up'
  footer: ReactNode
  search: ReturnSearch
}

function describeSent({ email, link }: SentLink, isInviteOnly = false) {
  return link
    ? {
        title: 'Your link is ready',
        text: "Email isn't set up on this computer, so you can open your link right here.",
      }
    : {
        title: 'Check your email',
        text: isInviteOnly
          ? `If ${email} has an account or an invite, a sign-in link is on its way. It works for 5 minutes.`
          : `We sent a sign-in link to ${email}. It works for 5 minutes.`,
      }
}

export function AuthPage({ title, subtitle, mode, footer, search }: AuthPageProps) {
  const [sent, setSent] = useState<SentLink>()
  const { data: options } = useQuery(signInOptionsQuery)
  const returnPath = findReturnPath(search)
  const heading = sent ? describeSent(sent, options?.inviteOnly) : { title, text: subtitle }
  return (
    <EntryPage>
      <AnimatePresence mode="wait" initial>
        <motion.div
          key={sent ? 'sent' : 'form'}
          variants={cascade}
          initial="hidden"
          animate="shown"
          exit={{ opacity: 0, y: -8 }}
          className="mt-6 flex flex-col"
        >
          <motion.h1 variants={rise} className="text-title font-semibold">
            {heading.title}
          </motion.h1>
          <motion.p
            variants={rise}
            className="mt-1.5 text-[15px] leading-6 font-normal text-ink-soft"
          >
            {heading.text}
          </motion.p>
          {sent ? (
            <motion.div variants={rise} className="mt-6 flex flex-col items-start gap-5">
              {sent.link && <OpenLinkButton link={sent.link} />}
              <button
                type="button"
                onClick={() => setSent(undefined)}
                className="text-sm text-ink underline-offset-4 hover:underline"
              >
                Use another email
              </button>
            </motion.div>
          ) : (
            <>
              <motion.div variants={rise} className="mt-7">
                <EmailForm mode={mode} returnPath={returnPath} onSent={setSent} />
              </motion.div>
              <motion.div variants={rise}>
                <OtherWays returnPath={returnPath} showPasskey={mode === 'sign-in'} />
              </motion.div>
              <motion.p variants={rise} className="mt-7 text-sm font-normal text-ink-soft">
                {footer}
              </motion.p>
            </>
          )}
        </motion.div>
      </AnimatePresence>
    </EntryPage>
  )
}

function OpenLinkButton({ link }: { link: string }) {
  return (
    <Button look="main" size="large" onClick={() => window.location.assign(link)}>
      Open sign-in link
    </Button>
  )
}
