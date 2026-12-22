import { Icon } from '../../shared/ui/icon.tsx'
import { type findPage, guidePages } from './content/guide.ts'
import { writeForAgents } from './content/read-guide.ts'
import { useCopy } from './text/use-copy.ts'

type CopyPageProps = { page: NonNullable<ReturnType<typeof findPage>> }

const names = {
  ready: 'Copy as Markdown',
  copied: 'Copied',
  failed: 'This browser can’t copy. Open the Markdown instead',
}
const actionLook =
  'flex h-10 items-center gap-2 text-[15px] font-normal text-ink-soft transition-colors hover:text-ink'

export function CopyPage({ page }: CopyPageProps) {
  const { status, copy } = useCopy()

  function copyPage() {
    const address = window.location.origin
    const source = `From ${address}/docs/${page.name}. All ${guidePages.length} pages are listed at ${address}/llms.txt.`
    copy(`${writeForAgents(page, address)}\n---\n\n${source}\n`)
  }

  return (
    <div className="mt-4 flex flex-wrap items-center gap-x-6">
      <button type="button" onClick={copyPage} className={actionLook}>
        <Icon name={status === 'copied' ? 'check' : 'copy'} />
        <span aria-live="polite">{names[status]}</span>
      </button>
      <a href={`/docs/${page.name}.md`} target="_blank" rel="noreferrer" className={actionLook}>
        <Icon name="document" />
        Open as Markdown
      </a>
    </div>
  )
}
