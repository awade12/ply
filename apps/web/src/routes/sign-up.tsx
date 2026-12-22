import { useQuery } from '@tanstack/react-query'
import { createFileRoute, Link } from '@tanstack/react-router'
import { AuthPage } from '../features/account/auth-page.tsx'
import { returnSearch } from '../features/account/return/return-path.ts'
import { signInOptionsQuery } from '../features/account/ways/sign-in-options.ts'

export const Route = createFileRoute('/sign-up')({
  validateSearch: returnSearch,
  component: SignUp,
})

function SignUp() {
  const search = Route.useSearch()
  const { data: options } = useQuery(signInOptionsQuery)
  return (
    <AuthPage
      search={search}
      mode="sign-up"
      title="Create your account"
      subtitle={
        search.invite || options?.inviteOnly
          ? 'You need an invite. Use the email it was sent to.'
          : 'Free, for the whole team.'
      }
      footer={
        <>
          Already have an account?{' '}
          <Link to="/sign-in" search={search} className="font-medium text-ink">
            Sign in
          </Link>
        </>
      }
    />
  )
}
