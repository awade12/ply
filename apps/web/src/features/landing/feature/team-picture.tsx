const rows = [
  { name: 'Name', value: 'App' },
  { name: 'Short code', text: 'The start of every issue number', value: 'APP' },
  {
    name: 'Stuck after',
    text: 'When someone has held an issue this long, it’s marked',
    value: '5 days',
  },
  { name: 'Cycles', text: 'Plan work in rounds of a week or more', isOn: true },
  { name: 'Sort', text: 'Go through issues that nobody has', isOn: true },
  { name: 'Recap', text: 'Look back at each week, with graphs', isOn: false },
]

export function TeamPicture() {
  return (
    <div className="w-full rounded-t-[20px] bg-panel px-5 pt-7 pb-8 text-sm font-normal text-ink-soft sm:px-10 sm:pt-9">
      <p className="text-title font-semibold text-ink">App</p>
      <p className="mt-1 mb-4 text-[15px] leading-6">Set this team up the way it works.</p>
      {rows.map(({ name, text, value, isOn }) => (
        <div key={name} className="flex min-h-17 items-center justify-between gap-6">
          <p className="text-ui text-ink-muted">
            <span className="block text-sm leading-5.5 font-medium text-ink">{name}</span>
            {text}
          </p>
          {value ? (
            <span className="shrink-0">{value}</span>
          ) : (
            <span
              className={`flex h-5 w-8.5 shrink-0 rounded-full p-0.5 ${isOn ? 'justify-end bg-ink' : 'bg-line-strong'}`}
            >
              <span className={`size-4 rounded-full ${isOn ? 'bg-panel' : 'bg-ink-muted'}`} />
            </span>
          )}
        </div>
      ))}
    </div>
  )
}
