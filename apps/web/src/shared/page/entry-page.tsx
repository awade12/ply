import type { ReactNode } from 'react'
import { PlyLogo } from '../brand/ply-logo.tsx'

export function EntryPage({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto min-h-dvh w-full max-w-[420px] px-5 pt-[min(20vh,176px)] pb-12">
      <PlyLogo />
      {children}
    </main>
  )
}
