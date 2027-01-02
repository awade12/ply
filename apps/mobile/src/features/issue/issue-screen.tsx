import { router } from 'expo-router'
import { EmptyPage } from '../../shared/surface/empty-page.tsx'
import { IssuePage } from './issue-page.tsx'
import { useOpenIssue } from './use-open-issue.ts'

export function IssueScreen() {
  const { data, error, refetch, team, name, path } = useOpenIssue()
  if (data && team) {
    return (
      <IssuePage key={data.issue.id} detail={data} name={name} path={path} onReload={refetch} />
    )
  }
  if (!error && team) return <EmptyPage />
  return (
    <EmptyPage
      title="Can't open this issue"
      text={error?.message ?? 'It may be deleted, or in a team you can’t see.'}
      action="Go back"
      onAction={() => router.back()}
    />
  )
}
