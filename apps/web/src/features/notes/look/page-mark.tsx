import type { DocumentKind, PageIcon } from '@tracker/contract'
import { Icon } from '../../../shared/ui/icon.tsx'
import { iconArt } from './icon-art.tsx'

const plainIcons = { note: 'document', decision: 'decision' } as const

export function IconArt({ icon, className }: { icon: PageIcon; className: string }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className={`shrink-0 ${className}`}>
      {iconArt[icon]}
    </svg>
  )
}

type PageMarkProps = { page: { icon: PageIcon | null; kind: DocumentKind }; className?: string }

export function PageMark({ page: { icon, kind }, className = 'text-ink-soft' }: PageMarkProps) {
  if (icon) return <IconArt icon={icon} className="-mx-0.5 size-5" />
  return <Icon name={plainIcons[kind]} className={className} />
}
