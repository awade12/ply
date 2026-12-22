import { useQuery } from '@tanstack/react-query'
import { describeExactMoment } from '../../shared/date/days.ts'
import { findChanges, openedVersionQuery } from './version-query.ts'

export function VersionLine() {
  const { data: opened } = useQuery(openedVersionQuery)
  if (!opened) return null
  const { version, build, builtAt } = opened
  return (
    <p className="flex flex-wrap gap-x-4 font-normal text-ink-muted" title={`Build ${build}`}>
      <span>Ply {version}</span>
      <span>Updated {describeExactMoment(builtAt).replace('Today', 'today')}</span>
      <a
        href={findChanges(version)}
        target="_blank"
        rel="noreferrer"
        className="transition-colors hover:text-ink"
      >
        What's new
      </a>
    </p>
  )
}
