import type { QueryClient } from '@tanstack/react-query'
import { createRootRouteWithContext, Link, Outlet } from '@tanstack/react-router'

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: Outlet,
  notFoundComponent: NotFound,
  errorComponent: ({ error }) => (
    <Message
      title="Something went wrong"
      text={error instanceof Error ? error.message : 'Try again.'}
    />
  ),
})

function NotFound() {
  return <Message title="Nothing here" text="This page moved, or you don't have access to it." />
}

function Message({ title, text }: { title: string; text: string }) {
  return (
    <main className="mx-auto max-w-sm px-5 pt-[28vh]">
      <h1 className="text-title font-semibold">{title}</h1>
      <p className="mt-1.5 mb-5 text-[15px] leading-6 font-normal text-ink-soft">{text}</p>
      <Link to="/" className="text-sm text-accent underline-offset-4 hover:underline">
        Go to your issues
      </Link>
    </main>
  )
}
