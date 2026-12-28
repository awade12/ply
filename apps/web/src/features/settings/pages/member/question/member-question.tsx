import type { ReactNode } from 'react'
import { Button } from '../../../../../shared/ui/button.tsx'

type MemberQuestionProps = { text: string; yes: ReactNode; no: string; onNo: () => void }

export const MemberQuestion = ({ text, yes, no, onNo }: MemberQuestionProps) => (
  <div className="mb-3 pl-11.5">
    <p className="leading-5 font-normal wrap-anywhere text-ink-soft">{text}</p>
    <div className="mt-2 flex gap-2">
      {yes}
      <Button look="bare" className="shrink-0" onClick={onNo}>
        {no}
      </Button>
    </div>
  </div>
)
