import { Icon } from '../../../shared/ui/icon.tsx'

const choices = [
  { icon: 'arrow', name: 'Give to someone', text: 'It becomes their move' },
  { icon: 'cycle', name: 'Put in this cycle', text: 'Anyone can pick it up' },
  { icon: 'archive', name: 'Keep in backlog', text: 'Not now, but worth keeping' },
  { icon: 'close', name: 'Close it', text: 'It doesn’t matter anymore' },
] as const

export function SortPicture() {
  return (
    <div className="w-full rounded-t-[20px] bg-panel p-5 font-normal text-ink-muted sm:p-8">
      <p>
        <span className="mr-2.5 font-mono">APP-34</span>
        In the backlog since November 18
      </p>
      <p className="mt-2.5 text-title font-semibold text-ink">Warn when a dock is almost full</p>
      <p className="mt-4 text-[15px] leading-6 text-ink-soft">
        Riders get to a dock and find no free space, then ride around looking for another.
      </p>
      <p className="mt-3 text-[15px] leading-6 text-ink-soft">
        We already know how many spaces are left. The map just doesn’t show it.
      </p>
      <div className="mt-10 flex items-center gap-5">
        <p className="flex-1 leading-5">
          <span className="mb-1 block text-[15px] leading-5.5 font-medium text-ink">
            Give it to Noor, in this cycle
          </span>
          Claude suggests this because Noor made the dock map and has the least to do right now.
        </p>
        <span className="rounded-[9px] bg-accent px-3.5 py-2 font-semibold text-accent-ink">
          Agree
        </span>
      </div>
      <div className="mt-6 flex flex-col gap-0.5">
        {choices.map(({ icon, name, text }, index) => (
          <p key={name} className="flex h-11 items-center gap-3">
            <Icon name={icon} className="text-ink-soft" />
            <span className="w-37 text-sm font-medium text-ink">{name}</span>
            <span className="max-sm:hidden">{text}</span>
            <span className="ml-auto">{index + 1}</span>
          </p>
        ))}
      </div>
    </div>
  )
}
