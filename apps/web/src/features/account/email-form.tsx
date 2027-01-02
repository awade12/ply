import { useMutation } from '@tanstack/react-query'
import { readJson } from '@tracker/client'
import { type FormEvent, useState } from 'react'
import { authClient } from '../../shared/api/auth-client.ts'
import { api } from '../../shared/api/client.ts'
import { Button } from '../../shared/ui/button.tsx'
import { TextField } from '../../shared/ui/text-field.tsx'

export type SentLink = { email: string; link: string | null }

type EmailFormProps = {
  mode: 'sign-in' | 'sign-up'
  returnPath: string
  onSent: (sent: SentLink) => void
}

export function EmailForm({ mode, returnPath, onSent }: EmailFormProps) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const isSignUp = mode === 'sign-up'

  const send = useMutation({
    mutationFn: async () => {
      const { error } = await authClient.signIn.magicLink({
        email,
        name: isSignUp ? name : email.split('@')[0],
        callbackURL: returnPath,
        errorCallbackURL: '/sign-in',
      })
      if (error) throw new Error(error.message ?? 'The email was not sent. Try again.')
      return readJson(api['local-sign-in-link'].$post({ json: { email } }))
    },
    onSuccess: ({ link }) => onSent({ email, link }),
  })

  function submit(event: FormEvent) {
    event.preventDefault()
    send.mutate()
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      {isSignUp && (
        <TextField
          label="Your name"
          autoComplete="name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
        />
      )}
      <TextField
        label="Work email"
        type="email"
        autoComplete="email webauthn"
        placeholder="you@company.com"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        required
      />
      <Button type="submit" look="main" size="large" disabled={send.isPending}>
        {isSignUp ? 'Create account' : 'Email me a sign-in link'}
      </Button>
      {send.error && (
        <p role="alert" className="text-danger">
          {send.error.message}
        </p>
      )}
    </form>
  )
}
