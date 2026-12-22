import { useMutation, useQuery } from '@tanstack/react-query'
import { authClient } from '../../shared/api/auth-client.ts'
import { api, readJson } from '../../shared/api/client.ts'
import { Button } from '../../shared/ui/button.tsx'
import { Icon } from '../../shared/ui/icon.tsx'

type OtherWaysProps = { showPasskey: boolean; returnPath: string }

export function OtherWays({ showPasskey, returnPath }: OtherWaysProps) {
  const { data: options } = useQuery({
    queryKey: ['sign-in-options'],
    queryFn: () => readJson(api['sign-in-options'].$get()),
  })
  const passkey = useMutation({
    mutationFn: async () => {
      const result = await authClient.signIn.passkey()
      if (result?.error) throw new Error('That passkey did not work. Try your email instead.')
      window.location.assign(returnPath)
    },
  })

  if (!showPasskey && !options?.github) return null
  return (
    <div className="flex flex-col gap-2.5">
      <div className="my-2.5 flex items-center gap-3.5 font-normal text-ink-muted before:h-px before:flex-1 before:bg-line-strong after:h-px after:flex-1 after:bg-line-strong">
        or
      </div>
      {showPasskey && (
        <Button size="large" disabled={passkey.isPending} onClick={() => passkey.mutate()}>
          <Icon name="key" />
          Use a passkey
        </Button>
      )}
      {options?.github && (
        <Button
          size="large"
          onClick={() => authClient.signIn.social({ provider: 'github', callbackURL: returnPath })}
        >
          Continue with GitHub
        </Button>
      )}
      {passkey.error && (
        <p role="alert" className="text-danger">
          {passkey.error.message}
        </p>
      )}
    </div>
  )
}
