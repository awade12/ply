import { Icon } from './icon.tsx'

const colors = ['#3f7f72', '#94713a', '#4a669e', '#7a5c9e', '#8a5560', '#55773f']

const sizes = { small: 'size-5 text-[10px]', large: 'size-8 text-[13px]' }

function colorFor(id: string) {
  const total = [...id].reduce((sum, letter) => sum + letter.charCodeAt(0), 0)
  return colors[total % colors.length]
}

type AvatarProps = {
  person?: { id: string; name: string; isAgent?: boolean }
  size?: keyof typeof sizes
}

export function Avatar({ person, size = 'small' }: AvatarProps) {
  if (!person) {
    return (
      <span
        className={`shrink-0 rounded-full border border-dashed border-ink-muted/60 ${sizes[size]}`}
      />
    )
  }
  if (person.isAgent) {
    return (
      <span
        aria-hidden="true"
        className={`relative grid shrink-0 place-items-center border border-line-strong bg-chip text-ink ${size === 'large' ? 'rounded-lg' : 'rounded-[5px]'} ${sizes[size]}`}
      >
        <Icon name="agent" className={size === 'large' ? 'size-5!' : 'size-3.5!'} />
      </span>
    )
  }
  return (
    <span
      aria-hidden="true"
      style={{ backgroundColor: colorFor(person.id) }}
      className={`relative grid shrink-0 place-items-center rounded-full font-semibold text-white ${sizes[size]}`}
    >
      {person.name.charAt(0).toUpperCase()}
    </span>
  )
}
