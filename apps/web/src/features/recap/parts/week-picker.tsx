import { Link } from '@tanstack/react-router'
import { moveWeeks } from '@tracker/contract'
import { Icon } from '../../../shared/ui/icon.tsx'
import { describeWeek, readThisWeek } from '../data/weeks.ts'

type WeekPickerProps = { week: string; hasEarlier: boolean }

const step =
  'grid size-7 place-items-center rounded-[7px] text-ink-soft transition-colors hover:bg-selected hover:text-ink aria-disabled:pointer-events-none aria-disabled:opacity-35'

export function WeekPicker({ week, hasEarlier }: WeekPickerProps) {
  const isLatest = week === readThisWeek()
  return (
    <div className="mr-1 flex shrink-0 items-center gap-0.5">
      <Link
        from="/$workspace/$team/recap"
        to="."
        search={{ week: moveWeeks(week, -1) }}
        replace
        disabled={!hasEarlier}
        aria-label="The week before"
        title="The week before"
        className={step}
      >
        <Icon name="back" />
      </Link>
      <span className="min-w-28 text-center">{isLatest ? 'This week' : describeWeek(week)}</span>
      <Link
        from="/$workspace/$team/recap"
        to="."
        search={{ week: moveWeeks(week, 1) }}
        replace
        disabled={isLatest}
        aria-label="The week after"
        title="The week after"
        className={step}
      >
        <Icon name="next" />
      </Link>
    </div>
  )
}
