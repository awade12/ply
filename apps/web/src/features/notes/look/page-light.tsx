import { type PageLook, pageLights } from '@tracker/client'
import type { PageIcon } from '@tracker/contract'

export function IconLight({ icon, className }: { icon: PageIcon; className: string }) {
  const [back, right, left] = pageLights[icon]
  return (
    <svg
      viewBox="0 0 142 76"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={`block ${className}`}
    >
      <path d="M0 0H142V76H0Z" className={back} />
      <circle cx="113" cy="33" r="30" className={right} />
      <circle cx="23" cy="48" r="33" className={left} />
    </svg>
  )
}

export function PageLight({ page, className }: { page: PageLook; className: string }) {
  const { icon, coverImageId } = page
  if (coverImageId) {
    return (
      <img src={`/api/images/${coverImageId}`} alt="" className={`object-cover ${className}`} />
    )
  }
  return icon && <IconLight icon={icon} className={className} />
}
