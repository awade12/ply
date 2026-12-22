import type { ReactNode } from 'react'

export function PanelSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col">
      <h2 className="mb-2.5 font-normal text-ink-muted">{title}</h2>
      {children}
    </section>
  )
}
