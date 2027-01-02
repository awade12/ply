import type { DocumentKind, PageIcon } from '@tracker/contract'
import { Icon } from '../../../shared/mark/icon.tsx'
import { IconArt } from './icon-art.tsx'

const plainIcons = { note: 'document', decision: 'decision' } as const

type NoteMarkProps = {
  note: { icon: PageIcon | null; kind: DocumentKind }
  className: string
}

export function NoteMark({ note: { icon, kind }, className }: NoteMarkProps) {
  if (icon) return <IconArt icon={icon} className={className} />
  return <Icon name={plainIcons[kind]} className={`text-ink-soft ${className}`} />
}
