import { Stage } from '../stage.tsx'
import { aiLogos } from './ai-logos.ts'
import { GuidePicture } from './guide-picture.tsx'

const ways = [
  {
    name: 'MCP',
    text: 'Sign in from the AI app you already use. It can pass issues, write docs and plan cycles for you.',
  },
  {
    name: 'API',
    text: 'Build your own tools and scripts. What works today keeps working after an update.',
  },
  {
    name: 'Webhooks',
    text: 'Tell your other tools the moment something changes, like when it’s someone’s move.',
  },
]

export function ConnectSection() {
  return (
    <section>
      <h2 className="text-center font-display text-[34px] leading-10 font-medium tracking-[-0.03em] text-balance sm:text-[44px] sm:leading-[50px]">
        Yes, it has an API and MCP
      </h2>
      <ul className="mt-12 grid grid-cols-4 gap-y-10 sm:mt-18 lg:grid-cols-8">
        {aiLogos.map(({ name, path }) => (
          <li
            key={name}
            className="flex flex-col items-center gap-4 text-[13px] font-normal text-ink-muted sm:text-[15px]"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" className="size-9 fill-ink sm:size-11">
              <path d={path} fillRule="evenodd" />
            </svg>
            {name}
          </li>
        ))}
      </ul>
      <dl className="mt-14 mb-12 grid gap-x-15 gap-y-8 text-[17px] leading-7 sm:mt-18 sm:mb-18 sm:text-lg sm:leading-7 lg:grid-cols-3">
        {ways.map(({ name, text }) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd className="mt-1.5 max-w-120 font-normal text-ink-soft">{text}</dd>
          </div>
        ))}
      </dl>
      <Stage colors="forest" className="flex justify-center px-4 py-8 sm:px-12 sm:py-14">
        <GuidePicture />
      </Stage>
    </section>
  )
}
