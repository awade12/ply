import { useMutation } from '@tanstack/react-query'
import { readJson } from '@tracker/client'
import { motion } from 'motion/react'
import { api } from '../../../shared/api/client.ts'
import { cascade, rise } from '../../../shared/motion/transitions.ts'
import { EntryPage } from '../../../shared/page/entry-page.tsx'
import { Button } from '../../../shared/ui/button.tsx'
import { useSignOut } from '../use-sign-out.ts'

export function PhonePage({ challenge, email }: { challenge: string; email: string }) {
  const signOut = useSignOut({ phone: challenge })
  const allow = useMutation({
    mutationFn: () => readJson(api.phone.codes.$post({ json: { challenge } })),
    onSuccess: ({ url }) => window.location.assign(url),
  })
  return (
    <EntryPage>
      <motion.div variants={cascade} initial="hidden" animate="shown" className="mt-6">
        <motion.h1 variants={rise} className="text-title font-semibold">
          Sign in to the Ply app?
        </motion.h1>
        <motion.p
          variants={rise}
          className="mt-1.5 text-[15px] leading-6 font-normal wrap-anywhere text-ink-soft"
        >
          You'll be signed in as {email}. Only continue if you just opened the app yourself.
        </motion.p>
        <motion.div variants={rise} className="mt-7 flex gap-2.5">
          <Button
            look="main"
            size="large"
            disabled={allow.isPending}
            onClick={() => allow.mutate()}
          >
            Continue
          </Button>
          <Button look="bare" size="large" onClick={signOut}>
            Use another account
          </Button>
        </motion.div>
        {allow.error && (
          <p role="alert" className="mt-3 text-danger">
            {allow.error.message}
          </p>
        )}
      </motion.div>
    </EntryPage>
  )
}
