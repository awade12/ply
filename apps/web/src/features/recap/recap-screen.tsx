import { useQuery } from '@tanstack/react-query'
import { motion } from 'motion/react'
import { cascade, rise } from '../../shared/motion/transitions.ts'
import type { IssueContext } from '../issue/data/issue-context.ts'
import { AppShell } from '../shell/app-shell.tsx'
import type { Team } from '../team/workspace-queries.ts'
import { describeResult } from './data/describe-recap.ts'
import { recapQuery } from './data/recap-query.ts'
import { FinishedGraph } from './graph/finished-graph.tsx'
import { SpeedGraph } from './graph/speed-graph.tsx'
import { DoneList } from './parts/done-list.tsx'
import { LongestWaits } from './parts/longest-waits.tsx'
import { WeekPicker } from './parts/week-picker.tsx'
import { WhoHasMoves } from './parts/who-has-moves.tsx'

type RecapScreenProps = { team: Team; context: IssueContext; week: string }

export function RecapScreen({ team, context, week }: RecapScreenProps) {
  const { data: recap, isPlaceholderData } = useQuery(recapQuery(team.id, week))
  const index = recap?.weeks.findIndex((each) => each.week === week) ?? -1
  const open = recap?.weeks[index]
  const shown = recap?.weeks.slice(1) ?? []
  const summary = recap?.summary
  const hasGraphs = shown.some(({ doneCount }) => doneCount > 0)
  const hasMoves = Boolean(recap?.moves.length)
  const writer = context.workspace.people.find(({ id }) => id === summary?.actorId)

  return (
    <AppShell
      workspace={context.workspace}
      isSeamless
      header={
        <>
          <span className="truncate text-ink-soft @max-md:hidden">{team.name}</span>
          <span className="text-ink-muted @max-md:hidden">›</span>
          <span className="flex-1">Recap</span>
          <WeekPicker week={week} hasEarlier={recap?.hasEarlier ?? false} />
        </>
      }
    >
      {recap && open && (
        <motion.div
          variants={cascade}
          initial="hidden"
          animate="shown"
          aria-busy={isPlaceholderData}
          className="mx-auto flex max-w-[1180px] flex-col gap-10 px-5 pt-4 pb-14 @4xl:px-10"
        >
          <motion.header variants={rise} className="max-w-[680px]">
            <h1 className="text-2xl font-semibold tracking-tight @3xl:text-title">
              {describeResult(open, recap.weeks[index - 1])}
            </h1>
            {summary ? (
              <>
                <p className="mt-2 text-[15px] leading-6 font-normal text-ink-soft">
                  {summary.text}
                </p>
                <p className="mt-2 font-normal text-ink-muted">
                  Summary by {summary.through ?? writer?.name ?? 'someone who left'}
                </p>
              </>
            ) : (
              <p className="mt-2 font-normal text-ink-muted">
                {open.doneCount > 0 &&
                  `Want a summary here? Ask your connected Claude to write the recap for ${team.name}.`}
                {!hasGraphs && 'Graphs show up here once the team finishes an issue.'}
              </p>
            )}
          </motion.header>
          <div
            className={`grid grid-cols-1 gap-x-18 gap-y-10 ${hasMoves && hasGraphs ? '@4xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]' : '@4xl:grid-cols-2'}`}
          >
            {hasGraphs && (
              <motion.div variants={rise}>
                <FinishedGraph weeks={shown} openWeek={week} />
              </motion.div>
            )}
            {hasMoves && (
              <motion.div variants={rise}>
                <WhoHasMoves recap={recap} team={team} context={context} />
              </motion.div>
            )}
            {hasGraphs && (
              <motion.div variants={rise}>
                <SpeedGraph weeks={shown} openWeek={week} />
              </motion.div>
            )}
            {hasMoves && (
              <motion.div variants={rise}>
                <LongestWaits waits={recap.waits} team={team} context={context} />
              </motion.div>
            )}
          </div>
          <motion.div variants={rise}>
            <DoneList key={week} done={recap.done} team={team} context={context} />
          </motion.div>
        </motion.div>
      )}
    </AppShell>
  )
}
