import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { signInOptionsQuery } from '../account/ways/sign-in-options.ts'

export function EntryActions() {
  const { data: options } = useQuery(signInOptionsQuery)
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-5.5 gap-y-3 text-base">
      <Link
        to="/docs/$page"
        params={{ page: 'host-it-yourself' }}
        className="flex h-11 items-center rounded-[9px] bg-accent px-5 font-semibold text-accent-ink transition hover:brightness-105"
      >
        Host it yourself
      </Link>
      <Link
        to={options?.inviteOnly ? '/sign-in' : '/sign-up'}
        className="flex h-11 items-center font-normal underline-offset-4 hover:underline"
      >
        {options?.inviteOnly ? 'Sign in' : 'Create an account'}
      </Link>
    </div>
  )
}
