import { Icon } from '../../shared/ui/icon.tsx'

const messages = {
  project: {
    title: 'No docs yet',
    text: 'Keep notes, plans and decisions next to the work. Select any line to turn it into an issue.',
  },
  workspace: {
    title: 'No notes yet',
    text: 'Meeting notes, ideas and how you work go here, for everyone in the workspace. Select any line to turn it into an issue.',
  },
}

export function EmptyDocs({ place }: { place: keyof typeof messages }) {
  const { title, text } = messages[place]
  return (
    <div className="mx-auto flex max-w-sm flex-col items-start px-5 pt-[20vh]">
      <Icon name="document" className="size-5 text-ink-muted" />
      <h2 className="mt-4 text-xl font-semibold tracking-tight">{title}</h2>
      <p className="mt-1.5 text-[15px] leading-6 font-normal text-ink-soft">{text}</p>
    </div>
  )
}
