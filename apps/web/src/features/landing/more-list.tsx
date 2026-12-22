const features = [
  { name: 'Cycles', text: 'Plan work a week or two at a time, and see what’s left.' },
  { name: 'Saved views', text: 'Keep the filters you use most one click away.' },
  { name: 'Waiting on', text: 'An issue that’s blocked isn’t anyone’s move until it’s free.' },
  { name: 'Quick menu', text: 'Press ⌘K to open or create anything from the keyboard.' },
  { name: 'Notifications', text: 'Hear about it when something becomes your move.' },
  {
    name: 'Linear import',
    text: 'Bring your export. Teams stay separate and numbers stay the same.',
  },
]

export function MoreList() {
  return (
    <section className="flex flex-col justify-between gap-10 lg:flex-row">
      <h2 className="max-w-110 font-display text-[34px] leading-10 font-medium tracking-[-0.03em] text-balance sm:text-[44px] sm:leading-[50px]">
        The rest of what a good tracker needs
      </h2>
      <dl className="grid gap-x-12 gap-y-8 text-[17px] leading-7 sm:grid-cols-2 sm:gap-y-10 lg:w-192">
        {features.map(({ name, text }) => (
          <div key={name}>
            <dt className="font-semibold">{name}</dt>
            <dd className="mt-1 font-normal text-ink-soft">{text}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
