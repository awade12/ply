import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { motion } from 'motion/react'
import { useEffect } from 'react'
import { PlyMark } from '../../shared/brand/ply-mark.tsx'
import { gentle } from '../../shared/motion/transitions.ts'
import { sessionQuery } from '../account/session-query.ts'
import { type findPage, showText } from './content/guide.ts'
import { readInline } from './content/split-page.ts'
import { CopyPage } from './copy-page.tsx'
import { GuideSearch } from './search/guide-search.tsx'
import { InlineText } from './text/inline-text.tsx'
import { PageText } from './text/page-text.tsx'
import { TopicList } from './topic-list.tsx'
import { TopicMenu } from './topic-menu.tsx'

type GuideScreenProps = { page: NonNullable<ReturnType<typeof findPage>> }

export function GuideScreen({ page }: GuideScreenProps) {
  const [, intro = '', ...rest] = showText(page.text).split('\n\n')

  const { data: session } = useQuery(sessionQuery)

  useEffect(() => {
    document.title = `${page.title} · Ply docs`
    if (!window.location.hash) window.scrollTo(0, 0)
    return () => {
      document.title = 'Ply'
    }
  }, [page])

  return (
    <div className="mx-auto max-w-[1440px] px-5 lg:px-15">
      <header className="flex h-15 items-center justify-between lg:h-20">
        <div className="flex items-center gap-2 text-xl leading-7 tracking-tight">
          <Link to="/" className="flex items-center gap-2 font-semibold">
            <PlyMark />
            Ply
          </Link>
          <Link to="/docs" className="font-normal text-ink-muted">
            Docs
          </Link>
        </div>
        <div className="flex items-center gap-6">
          <GuideSearch />
          <Link to={session?.data ? '/' : '/sign-in'} className="text-[15px] font-normal text-ink">
            {session?.data ? 'Open Ply' : 'Sign in'}
          </Link>
        </div>
      </header>
      <div className="lg:hidden">
        <TopicMenu page={page} />
      </div>
      <div className="flex gap-25 pt-6 pb-24 lg:pt-12">
        <aside className="sticky top-0 -mt-12 h-dvh w-55 shrink-0 max-lg:hidden">
          <div className="scroll-fade h-full overflow-y-auto pt-12 pb-10">
            <TopicList page={page} />
          </div>
        </aside>
        <motion.main
          key={page.name}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={gentle}
          className="min-w-0 max-w-[1000px] flex-1"
        >
          <h1 className="font-display text-[38px] leading-11 font-medium tracking-[-0.03em] sm:text-[52px] sm:leading-[58px]">
            {page.title}
          </h1>
          <p className="mt-4 max-w-[760px] text-[17px] leading-7 font-normal text-ink-soft sm:text-xl sm:leading-8">
            <InlineText tokens={readInline(intro)} />
          </p>
          <CopyPage page={page} />
          <PageText text={rest.join('\n\n')} />
        </motion.main>
      </div>
    </div>
  )
}
