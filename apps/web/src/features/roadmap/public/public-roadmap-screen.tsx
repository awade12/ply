// The page strangers read. It only knows what the server chose to share.
import { Link } from '@tanstack/react-router'
import { motion } from 'motion/react'
import { useEffect } from 'react'
import { PlyMark } from '../../../shared/brand/ply-mark.tsx'
import { formatDay } from '../../../shared/date/days.ts'
import { cascade, rise } from '../../../shared/motion/transitions.ts'
import { StatusMark } from '../../issue/marks/status-mark.tsx'
import { TeamArt } from '../../team/avatar/team-art.tsx'
import type { PublicRoadmap } from '../data/public-roadmap-query.ts'
import { PublicSection } from './public-section.tsx'

export function PublicRoadmapScreen({ roadmap }: { roadmap: PublicRoadmap }) {
  const { workspace, team, avatar, now, next, later, shipped } = roadmap
  const isEmpty = [now, next, later, shipped].every(({ length }) => length === 0)

  useEffect(() => {
    document.title = `${team} roadmap · ${workspace}`
    return () => {
      document.title = 'Ply'
    }
  }, [team, workspace])

  return (
    <div className="relative isolate min-h-dvh overflow-x-clip">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-110 overflow-hidden opacity-45 mask-b-from-10% mask-b-to-95%"
      >
        <TeamArt
          place={avatar}
          className="absolute top-0 left-1/2 aspect-square w-[130%] min-w-200 -translate-x-1/2 -translate-y-[15%] rounded-none! blur-[70px]"
        />
      </div>
      <motion.main
        variants={cascade}
        initial="hidden"
        animate="shown"
        className="mx-auto flex max-w-[1080px] flex-col gap-16 px-5 pt-6 pb-12 sm:px-10 sm:pt-10 lg:gap-22"
      >
        <motion.header variants={rise}>
          <p className="flex items-center gap-2.5 text-sm font-semibold">
            <TeamArt place={avatar} className="size-6" />
            <span className="min-w-0 flex-1">{workspace}</span>
          </p>
          <h1 className="mt-20 max-w-[800px] font-display text-[44px] leading-[1.05] font-semibold tracking-tight text-balance wrap-anywhere sm:mt-28 sm:text-[72px]">
            What’s next for {team}
          </h1>
        </motion.header>

        {isEmpty && (
          <motion.p variants={rise} className="text-lg font-normal text-ink-soft">
            Nothing to share yet. Come back soon.
          </motion.p>
        )}
        <PublicSection title="Now" items={now}>
          {({ title, text }) => (
            <>
              <h3 className="font-display text-2xl leading-8 font-semibold tracking-tight sm:text-[28px] sm:leading-9">
                {title}
              </h3>
              {text && (
                <p className="mt-1.5 text-base leading-6 font-normal text-ink-soft">{text}</p>
              )}
            </>
          )}
        </PublicSection>
        <PublicSection title="Next" items={next} isClose>
          {({ title, text }) => (
            <>
              <h3 className="text-lg leading-7 font-medium">{title}</h3>
              {text && (
                <p className="mt-0.5 text-[15px] leading-6 font-normal text-ink-muted">{text}</p>
              )}
            </>
          )}
        </PublicSection>
        <PublicSection title="Later" items={later} isClose>
          {({ title }) => (
            <h3 className="text-base leading-6 font-normal text-ink-muted">{title}</h3>
          )}
        </PublicSection>
        <PublicSection title="Shipped" items={shipped} isClose>
          {({ title, finishedAt }) => (
            <div className="flex items-start gap-3 text-base leading-6 font-normal text-ink-soft">
              <span className="flex h-6 items-center">
                <StatusMark status="done" />
              </span>
              <h3 className="min-w-0 flex-1">{title}</h3>
              {finishedAt && (
                <span className="shrink-0 text-sm leading-6 text-ink-muted">
                  {formatDay(new Date(finishedAt))}
                </span>
              )}
            </div>
          )}
        </PublicSection>

        <motion.footer variants={rise}>
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm font-normal text-ink-muted transition-colors hover:text-ink"
          >
            <PlyMark className="h-5" />
            Made with Ply
          </Link>
        </motion.footer>
      </motion.main>
    </div>
  )
}
