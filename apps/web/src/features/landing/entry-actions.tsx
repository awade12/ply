import { Link } from '@tanstack/react-router'

export function EntryActions() {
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
        to="/sign-up"
        className="flex h-11 items-center font-normal underline-offset-4 hover:underline"
      >
        Create an account
      </Link>
    </div>
  )
}
