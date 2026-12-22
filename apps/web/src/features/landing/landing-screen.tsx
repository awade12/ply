import { Link } from '@tanstack/react-router'
import { PlyMark } from '../../shared/brand/ply-mark.tsx'
import { BoardPicture } from './app/board-picture.tsx'
import { IssuesPicture } from './app/issues-picture.tsx'
import { MovesPicture } from './app/moves-picture.tsx'
import { ConnectSection } from './connect/connect-section.tsx'
import { EntryActions } from './entry-actions.tsx'
import { AgentPicture } from './feature/agent-picture.tsx'
import { NotesPicture } from './feature/notes-picture.tsx'
import { RecapPicture } from './feature/recap-picture.tsx'
import { SortPicture } from './feature/sort-picture.tsx'
import { TeamPicture } from './feature/team-picture.tsx'
import { MoreList } from './more-list.tsx'
import { SectionText } from './section-text.tsx'
import { Stage } from './stage.tsx'

const windowSpace = 'p-3 sm:p-8 lg:p-15'
const cutSpace = 'px-4 pt-6 sm:px-12 sm:pt-12'
const linkLook = 'transition-colors hover:text-ink'

const pairs = [
  {
    colors: 'meadow',
    label: 'Sort, with a suggestion from Claude',
    picture: <SortPicture />,
    title: 'Nothing gets forgotten',
    text: 'Sort shows you every issue nobody has, one at a time. Claude can suggest an answer, and you decide.',
  },
  {
    colors: 'ember',
    label: 'A weekly recap with graphs',
    picture: <RecapPicture />,
    title: 'See how the week really went',
    text: 'Recap counts what got finished, how long it took and what’s stuck, so nobody writes a status update.',
  },
] as const

export function LandingScreen() {
  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-8 lg:px-15">
      <header className="flex h-16 items-center justify-between sm:h-20">
        <Link
          to="/"
          className="flex items-center gap-2 font-display text-[22px] leading-7 font-semibold tracking-tight"
        >
          <PlyMark />
          Ply
        </Link>
        <nav className="flex items-center gap-5 text-base font-normal text-ink-soft sm:gap-7">
          <Link to="/docs" className={linkLook}>
            Docs
          </Link>
          <Link
            to="/docs/$page"
            params={{ page: 'host-it-yourself' }}
            className={`max-sm:hidden ${linkLook}`}
          >
            Setup guide
          </Link>
          <Link to="/sign-in" className="text-ink">
            Sign in
          </Link>
        </nav>
      </header>
      <main className="flex flex-col gap-26 sm:gap-40">
        <section className="pt-14 sm:pt-22">
          <div className="mb-12 flex flex-col items-center gap-5.5 text-center sm:mb-18">
            <h1 className="font-display text-[46px] leading-[50px] font-medium tracking-[-0.035em] text-balance sm:text-[60px] sm:leading-16 lg:text-[76px] lg:leading-20">
              Always know whose move it is
            </h1>
            <p className="max-w-140 text-lg leading-7 font-normal text-balance text-ink-soft sm:text-xl sm:leading-[30px]">
              A free issue tracker you host yourself, where people and agents take turns.
            </p>
            <div className="mt-2.5">
              <EntryActions />
            </div>
          </div>
          <Stage colors="sunset" label="Your move, the page Ply opens on" className={windowSpace}>
            <MovesPicture />
          </Stage>
        </section>
        <section>
          <SectionText
            title="Every issue says who has it, and for how long"
            text="Lime means it’s your move. Amber means someone has been holding it for a while and could use a nudge."
          />
          <Stage colors="dusk" label="A team’s issues in a list" className={windowSpace}>
            <IssuesPicture />
          </Stage>
        </section>
        <section>
          <SectionText
            title="Or see it all on a board"
            text="Drag a card and it stays exactly where you drop it. Everyone else sees it move right away."
          />
          <Stage colors="harbour" label="The same issues on a board" className={windowSpace}>
            <BoardPicture />
          </Stage>
        </section>
        <section>
          <SectionText
            title="Pass work to an agent the way you’d pass it to a teammate"
            text="Connect Claude with one line, or give an agent its own seat. It waits for its turn, and it can’t mark its own work as done."
          />
          <Stage
            colors="ocean"
            label="Claude passes an issue back for a review"
            className="px-4 py-8 sm:px-12 sm:py-16"
          >
            <AgentPicture />
          </Stage>
        </section>
        <ConnectSection />
        <section className="grid gap-x-6 gap-y-16 lg:grid-cols-2">
          {pairs.map(({ colors, label, picture, title, text }) => (
            <div key={title}>
              <Stage colors={colors} label={label} className={`lg:h-156 ${cutSpace}`}>
                {picture}
              </Stage>
              <h3 className="mt-7 font-display text-[28px] leading-[34px] font-medium tracking-tight">
                {title}
              </h3>
              <p className="mt-2 max-w-135 text-[17px] leading-7 font-normal text-ink-soft sm:text-lg sm:leading-7">
                {text}
              </p>
            </div>
          ))}
        </section>
        <section>
          <SectionText
            title="Take your notes here too"
            text="Meeting notes, plans and ideas sit in the project they belong to, or in Notes for everyone. It’s small on purpose, so you can just open a page and write."
          />
          <Stage
            colors="night"
            label="A note with issues and a checklist in it"
            className="px-3 pt-3 sm:px-8 sm:pt-8 lg:px-15 lg:pt-15"
          >
            <NotesPicture />
          </Stage>
        </section>
        <section className="grid items-center gap-x-6 gap-y-10 lg:grid-cols-2">
          <div>
            <h2 className="font-display text-[34px] leading-10 font-medium tracking-[-0.03em] sm:text-[44px] sm:leading-[50px]">
              Turn off what
              <br />
              you don’t need
            </h2>
            <p className="mt-5 max-w-120 text-[17px] leading-7 font-normal text-ink-soft sm:text-lg sm:leading-7">
              Every team picks its own pages. If you don’t plan in cycles, switch them off and
              they’re gone.
            </p>
          </div>
          <Stage colors="bloom" label="A team’s settings" className={cutSpace}>
            <TeamPicture />
          </Stage>
        </section>
        <MoreList />
        <section className="mx-auto max-w-215 font-display text-[26px] leading-9 font-medium tracking-[-0.025em] sm:text-4xl sm:leading-12">
          <p>
            I made Ply because I wanted a tracker I didn’t have to pay for, and could host myself.
          </p>
          <p className="mt-7">
            I use it every day in my studio. It’s time you had something that feels good, too.
          </p>
          <p className="mt-9 flex items-center gap-3 font-sans text-base font-normal tracking-normal text-ink-muted">
            <PlyMark />
            From the person who makes Ply
          </p>
        </section>
        <Stage
          colors="sunset"
          className="flex flex-col items-center px-4 py-24 text-center sm:py-34"
        >
          <h2 className="font-display text-[56px] leading-15 font-medium tracking-[-0.035em] sm:text-[76px] sm:leading-20">
            Your move
          </h2>
          <p className="mt-5 mb-8 text-lg font-normal sm:text-xl">Free, and on your own server.</p>
          <EntryActions />
        </Stage>
      </main>
      <footer className="flex flex-col justify-between gap-4 py-12 text-[15px] font-normal text-ink-soft sm:flex-row">
        <p className="text-ink-muted">In chess, one player’s turn is called a ply.</p>
        <nav aria-label="More" className="flex flex-wrap gap-x-7 gap-y-3">
          <Link to="/docs" className={linkLook}>
            Docs
          </Link>
          <Link to="/docs/$page" params={{ page: 'host-it-yourself' }} className={linkLook}>
            Setup guide
          </Link>
          <Link to="/docs/$page" params={{ page: 'ai-apps' }} className={linkLook}>
            Connect Claude
          </Link>
          <a href="https://github.com/awade12/ply" className={linkLook}>
            Source code
          </a>
          <a href="/licences.md" className={linkLook}>
            Licences
          </a>
          <Link to="/sign-in" className={linkLook}>
            Sign in
          </Link>
        </nav>
      </footer>
    </div>
  )
}
