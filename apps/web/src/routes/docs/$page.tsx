import { createFileRoute, notFound } from '@tanstack/react-router'
import { GuideScreen } from '../../features/guide/guide-screen.tsx'

export const Route = createFileRoute('/docs/$page')({
  loader: async ({ params }) => {
    const { findPage } = await import('../../features/guide/content/guide.ts')
    const page = findPage(params.page)
    if (!page) throw notFound()
    return page
  },
  component: DocsPage,
})

function DocsPage() {
  return <GuideScreen page={Route.useLoaderData()} />
}
