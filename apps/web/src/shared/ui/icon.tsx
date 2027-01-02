import { type IconName, iconPaths, iconTints } from '@tracker/client'

export function Icon({ name, className = '' }: { name: IconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className={`size-4 shrink-0 ${className}`}
    >
      {iconTints[name] && <path d={iconTints[name]} fill="currentColor" fillOpacity="0.16" />}
      <path
        d={iconPaths[name]}
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
