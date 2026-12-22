import { createContext, useContext } from 'react'
import type { IssueStart } from '../issue/create/new-issue-form.tsx'
import type { IssueContext } from '../issue/data/issue-context.ts'

export type IssuePlace = { teamId: string; number: string }

export type IssueStepName = 'actions' | 'pass' | 'status' | 'due' | 'labels' | 'parent' | 'wait'

export type MenuStep =
  { name: 'home' } | { name: 'doc'; title: string } | { name: IssueStepName; place: IssuePlace }

export type Menu = {
  context: IssueContext
  onBack?: () => void
  close: () => void
  show: (step: MenuStep) => void
  startIssue: (start: IssueStart) => void
  startProject: (name: string) => void
}

export const QuickMenuContext = createContext<() => void>(() => {})

export const useOpenMenu = () => useContext(QuickMenuContext)
