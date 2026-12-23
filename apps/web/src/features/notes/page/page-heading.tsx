import type { Page } from '../data/page-tree.ts'
import type { Pages } from '../data/use-pages.ts'
import { LookPicker } from '../look/look-picker.tsx'

type PageHeadingProps = { page: Page; onChange: Pages['change'] }

export function PageHeading({ page, onChange }: PageHeadingProps) {
  return (
    <div className="pt-20 pb-4 @max-xl:pt-12">
      <LookPicker page={page} onChange={(input) => onChange(page.id, input)} />
    </div>
  )
}
