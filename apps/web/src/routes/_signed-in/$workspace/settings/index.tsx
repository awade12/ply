import { createFileRoute } from '@tanstack/react-router'
import { ProfilePage } from '../../../../features/settings/pages/profile-page.tsx'

export const Route = createFileRoute('/_signed-in/$workspace/settings/')({
  component: ProfilePage,
})
