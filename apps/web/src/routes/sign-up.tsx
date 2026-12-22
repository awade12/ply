import { createFileRoute, Link } from '@tanstack/react-router'
import { AuthPage } from '../features/account/auth-page.tsx'
import { returnSearch } from '../features/account/return/return-path.ts'

export const Route = createFileRoute('/sign-up')({
  validateSearch: returnSearch,
  component: SignUp,
})

function SignUp() {
  const search = Route.useSearch()
  return (
    <AuthPage
      search={search}
      mode="sign-up"
      title="Create your account"
      subtitle={
        search.invite ? 'Use the email your invite was sent to.' : 'Free, for the whole team.'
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
