import { motion } from 'motion/react'
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import { NewIssueDialog } from '../issue/create/new-issue-dialog.tsx'
import type { IssueStart } from '../issue/create/new-issue-form.tsx'
import type { IssueContext } from '../issue/data/issue-context.ts'
import { useCreateShortcut } from '../issue/use-create-shortcut.ts'
import { NewProjectDialog } from '../project/list/new-project-dialog.tsx'
import { useCurrentPlace, useKeepPlace } from './data/recent-places.ts'
import { DocStep } from './home/doc-step.tsx'
import { HomeStep } from './home/home-step.tsx'
import { IssueStep } from './issue/issue-step.tsx'
import { MenuWindow } from './list/menu-window.tsx'
import { type Menu, type MenuStep, QuickMenuContext } from './menu-context.ts'

function CurrentStep({ step, menu }: { step: MenuStep; menu: Menu }) {
  if (step.name === 'home') return <HomeStep menu={menu} />
  if (step.name === 'doc') return <DocStep menu={menu} title={step.title} />
  return <IssueStep menu={menu} name={step.name} place={step.place} />
}

export function QuickMenu({ context, children }: { context: IssueContext; children: ReactNode }) {
  const [steps, setSteps] = useState<MenuStep[]>([])
  const [issueStart, setIssueStart] = useState<IssueStart>()
  const [projectName, setProjectName] = useState<string>()
  const hasNextWindow = useRef(false)
  const place = useCurrentPlace(context)
  const step = steps.at(-1)
  const [team] = context.workspace.teams
  useKeepPlace(context)

  const open = useCallback(() => {
    hasNextWindow.current = false
    setSteps([{ name: 'home' }])
  }, [])
  const close = useCallback(() => setSteps([]), [])

  useCreateShortcut(() => {
    const projectId = place && 'projectId' in place ? place.projectId : undefined
    if (team) setIssueStart({ team, projectId })
  }, window)

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      const isShortcut = event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)
      if (!isShortcut || event.shiftKey || event.altKey || event.defaultPrevented) return
      event.preventDefault()
      if (step) close()
      else if (!document.querySelector('[role=dialog]')) open()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [step, open, close])

  const onBack = steps.length > 1 ? () => setSteps(steps.slice(0, -1)) : undefined
  const menu: Menu = {
    context,
    onBack,
    close,
    show: (next) => setSteps([...steps, next]),
    startIssue: (start) => {
      hasNextWindow.current = true
      close()
      setIssueStart(start)
    },
    startProject: (name) => {
      hasNextWindow.current = true
      close()
      setProjectName(name)
    },
  }

  return (
    <QuickMenuContext value={open}>
      {children}
      <MenuWindow
        isOpen={Boolean(step)}
        shouldReturnFocus={() => !hasNextWindow.current}
        onBack={onBack}
        onClose={close}
      >
        {step && (
          <motion.div
            key={steps.length}
            initial={steps.length > 1 ? { opacity: 0, x: 14 } : false}
            animate={{ opacity: 1, x: 0 }}
            className="flex min-h-0 flex-1 flex-col"
          >
            <CurrentStep step={step} menu={menu} />
          </motion.div>
        )}
      </MenuWindow>
      <NewIssueDialog
        context={context}
        start={issueStart}
        onClose={() => setIssueStart(undefined)}
      />
      <NewProjectDialog
        workspace={context.workspace}
        isOpen={projectName !== undefined}
        startName={projectName}
        onClose={() => setProjectName(undefined)}
      />
    </QuickMenuContext>
  )
}
