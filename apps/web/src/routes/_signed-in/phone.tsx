import { createFileRoute, notFound } from '@tanstack/react-router'
import { allowPhoneInput } from '@tracker/contract'
import { z } from 'zod'
import { PhonePage } from '../../features/account/phone/phone-page.tsx'

export const Route = createFileRoute('/_signed-in/phone')({
  validateSearch: z.object({ phone: z.string().catch('') }),
  loaderDeps: ({ search }) => search,
  loader: ({ deps: { phone } }) => {
    if (!allowPhoneInput.safeParse({ challenge: phone }).success) throw notFound()
  },
  component: Phone,
})

function Phone() {
  const { user } = Route.useRouteContext()
  const { phone } = Route.useSearch()
  return <PhonePage challenge={phone} email={user.email} />
}
