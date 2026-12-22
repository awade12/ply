import { logoSize, maxLogoFileBytes } from '@tracker/contract'
import { Icon } from '../../../shared/ui/icon.tsx'
import type { LogoProblems, LogoRule } from './read-logo.ts'

const rules: { rule: LogoRule; text: string }[] = [
  { rule: 'file', text: `PNG, JPEG or WebP, up to ${maxLogoFileBytes / 1024 / 1024} MB` },
  { rule: 'square', text: `Square, at least ${logoSize} × ${logoSize} pixels` },
  { rule: 'filled', text: 'Fills the whole square, nothing see-through' },
  { rule: 'clear', text: 'A simple mark, still clear when it’s tiny' },
]

export function LogoRules({ problems }: { problems: LogoProblems }) {
  return (
    <ul aria-label="Logo rules" className="mt-1.5 flex flex-col gap-1.5">
      {rules.map(({ rule, text }) => {
        const problem = problems[rule]
        return (
          <li key={rule} className={`flex gap-2 ${problem ? 'text-danger' : ''}`}>
            {problem ? (
              <Icon name="close" className="mt-px" />
            ) : (
              <span className="mx-1.5 mt-[7px] size-1 shrink-0 rounded-full bg-ink-muted" />
            )}
            <span>
              {text}
              {problem && <span className="block text-ink-soft">{problem}</span>}
            </span>
          </li>
        )
      })}
    </ul>
  )
}
