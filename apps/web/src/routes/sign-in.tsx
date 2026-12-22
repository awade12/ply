import { createFileRoute, Link } from '@tanstack/react-router'
import { AuthPage } from '../features/account/auth-page.tsx'
import { returnSearch } from '../features/account/return/return-path.ts'

export const Route = createFileRoute('/sign-in')({
  validateSearch: returnSearch,
  component: SignIn,
})

function SignIn() {
  const search = Route.useSearch()
  return (
    <AuthPage
      search={search}
      mode="sign-in"
      title="Welcome back"
      subtitle={
        search.invite
          ? 'Sign in with the email your invite was sent to.'
          : 'Sign in to see what needs you.'
      }
      footer={
        <>
          New here?{' '}
          <Link to="/sign-up" search={search} className="font-medium text-ink">
            Create an account
          </Link>
        </>
      }
    />
  )
}
