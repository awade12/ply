import type { IconName } from '@tracker/client'
import { Press } from '../button/press.tsx'
import { Icon } from '../mark/icon.tsx'
import { Words } from '../text/words.tsx'

type PlaceLineProps = {
  icon: IconName
  name: string
  text?: string
  tone?: string
  onPress: () => void
}

export function PlaceLine({ icon, name, text, tone = 'text-ink-muted', onPress }: PlaceLineProps) {
  return (
    <Press
      label={text ? `${name}, ${text}` : name}
      onPress={onPress}
      className="min-h-12 flex-row items-center gap-3 px-6"
    >
      <Icon name={icon} className="size-5 text-ink-soft" />
      <Words className="flex-1 text-base leading-5.5 font-medium text-ink">{name}</Words>
      {text && <Words className={`text-[15px] leading-5 ${tone}`}>{text}</Words>}
      <Icon name="next" className="-mr-1 size-4.5 text-quiet" />
    </Press>
  )
}
