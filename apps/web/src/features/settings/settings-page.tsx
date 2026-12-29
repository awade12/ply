import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import { cascade, rise } from '../../shared/motion/transitions.ts'
import { VersionLine } from '../version/version-line.tsx'

type SettingsPageProps = {
  title: string
  intro: string
  error?: Error | null
  children: ReactNode
}

export function SettingsPage({ title, intro, error, children }: SettingsPageProps) {
  return (
    <motion.div
      variants={cascade}
      initial="hidden"
      animate="shown"
      className="mx-auto max-w-[1080px] px-5 pt-4 pb-16 @4xl:px-10"
    >
      <motion.header variants={rise} className="mb-6">
        <h1 className="text-title font-semibold">{title}</h1>
        <p className="mt-1 text-[15px] leading-6 font-normal text-ink-soft">{intro}</p>
      </motion.header>
      {error && (
        <p role="alert" className="mb-4 text-danger">
          {error.message}
        </p>
      )}
      <motion.div variants={rise}>{children}</motion.div>
      <motion.footer variants={rise} className="mt-12">
        <VersionLine />
      </motion.footer>
    </motion.div>
  )
}

type SettingRowProps = { label: string; hint?: ReactNode; children: ReactNode }

export function SettingRow({ label, hint, children }: SettingRowProps) {
  return (
    <div className="grid items-start gap-x-8 gap-y-1 py-3 @2xl:grid-cols-2">
      <div className="min-w-0 py-1 wrap-anywhere">
        <p className="text-sm leading-6">{label}</p>
        {hint && <div className="font-normal text-ink-muted">{hint}</div>}
      </div>
      <div className="flex min-h-8 min-w-0 flex-col items-start @2xl:items-end">{children}</div>
    </div>
  )
}

export const settingText = 'w-full text-sm leading-6 font-normal text-ink-soft @2xl:text-right'
