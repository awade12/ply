import { useQuery } from '@tanstack/react-query'
import { motion } from 'motion/react'
import { useState } from 'react'
import { cascade, rise } from '../../../shared/motion/transitions.ts'
import { Button } from '../../../shared/ui/button.tsx'
import { Icon } from '../../../shared/ui/icon.tsx'
import type { IssueContext } from '../../issue/data/issue-context.ts'
import { issuesQuery } from '../../issue/data/issue-queries.ts'
import { useChangeIssue } from '../../issue/data/use-change-issue.ts'
import { IssuePicker } from '../../issue/pick/issue-picker.tsx'
import { AppShell } from '../../shell/app-shell.tsx'
import type { Team } from '../../team/workspace-queries.ts'
import { arrangeRoadmap } from '../data/arrange-roadmap.ts'
import { ShippedList } from './list/shipped-list.tsx'
import { StageColumn } from './list/stage-column.tsx'
import { PublishMenu } from './publish-menu.tsx'

export function RoadmapScreen({ team, context }: { team: Team; context: IssueContext }) {
  const [isAdding, setIsAdding] = useState(false)
  const { data: issues } = useQuery(issuesQuery(team.id))
  const change = useChangeIssue()
  const roadmap = arrangeRoadmap(issues ?? [])
  const column = {
    context,
    onHide: (issueId: string) => change.mutate({ issueId, change: { isOnRoadmap: false } }),
  }
  return (
    <AppShell
      workspace={context.workspace}
      isSeamless
      header={
        <>
          <span className="truncate text-ink-soft @max-md:hidden">{team.name}</span>
          <span className="text-ink-muted @max-md:hidden">›</span>
          <span className="flex-1">Roadmap</span>
        </>
      }
    >
      {issues && (
        <motion.div
          variants={cascade}
          initial="hidden"
          animate="shown"
          className="mx-auto flex max-w-[1180px] flex-col gap-10 px-5 pt-4 pb-14 @4xl:px-10"
        >
          <motion.header
            variants={rise}
            className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4"
          >
            <div className="min-w-0">
              <h1 className="text-2xl font-semibold tracking-tight @3xl:text-title">Roadmap</h1>
              <p className="mt-1 text-[15px] leading-6 font-normal text-ink-soft">
                What {team.name} is making, and what comes after.
              </p>
            </div>
            <div className="-ml-3 flex items-center gap-1 @3xl:ml-0">
              <Button look="bare" onClick={() => setIsAdding(true)}>
                <Icon name="plus" />
                Add issues
              </Button>
              <PublishMenu team={team} workspace={context.workspace} />
            </div>
          </motion.header>
          {change.error && (
            <p role="alert" className="text-danger">
              {change.error.message}
            </p>
          )}
          {roadmap.count === 0 ? (
            <motion.p
              variants={rise}
              className="max-w-[440px] text-[15px] leading-6 font-normal text-ink-muted"
            >
              Nothing is on the roadmap yet. Add the issues people should know about, and they move
              along by themselves as the work does.
            </motion.p>
          ) : (
            <motion.div
              variants={rise}
              className="grid grid-cols-1 gap-x-10 gap-y-10 @4xl:grid-cols-[minmax(0,4fr)_minmax(0,3.5fr)_minmax(0,3fr)]"
            >
              <StageColumn stage="now" issues={roadmap.now} {...column} />
              <StageColumn stage="next" issues={roadmap.next} {...column} />
              <StageColumn stage="later" issues={roadmap.later} {...column} />
            </motion.div>
          )}
          {roadmap.shipped.length > 0 && (
            <motion.div variants={rise}>
              <ShippedList issues={roadmap.shipped} {...column} />
            </motion.div>
          )}
        </motion.div>
      )}
      <IssuePicker
        title="What should be on the roadmap?"
        teamId={team.id}
        context={context}
        isOpen={isAdding}
        staysOpen
        onClose={() => setIsAdding(false)}
        canChoose={({ isOnRoadmap }) => !isOnRoadmap}
        onChoose={({ id }) => change.mutate({ issueId: id, change: { isOnRoadmap: true } })}
      />
    </AppShell>
  )
}
