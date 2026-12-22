import { Link } from '@tanstack/react-router'
import { motion } from 'motion/react'
import { unfold } from '../../shared/motion/transitions.ts'
import { type findPage, guideParts } from './content/guide.ts'
import { listSections } from './content/split-page.ts'

type TopicListProps = { page: NonNullable<ReturnType<typeof findPage>> }

export function TopicList({ page }: TopicListProps) {
  return (
    <nav aria-label="Docs" className="flex flex-col gap-8 text-[15px] leading-6 font-normal">
      {guideParts.map(({ title, pages }) => (
        <div key={title}>
          <p className="mb-1.5 text-sm text-ink-muted">{title}</p>
          {pages.map((item) => (
            <div key={item.name}>
              <Link
                to="/docs/$page"
                params={{ page: item.name }}
                className={`block py-1.5 transition-colors hover:text-ink ${item.name === page.name ? 'font-semibold text-ink' : 'text-ink-soft'}`}
              >
                {item.title}
              </Link>
              {item.name === page.name && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  transition={unfold}
                  className="overflow-hidden text-sm"
                >
                  {listSections(page.text).map((section) => (
                    <Link
                      key={section.id}
                      to="/docs/$page"
                      params={{ page: page.name }}
                      hash={section.id}
                      className="block py-1 pl-3.5 text-ink-muted transition-colors last:mb-2 hover:text-ink"
                    >
                      {section.title}
                    </Link>
                  ))}
                </motion.div>
              )}
            </div>
          ))}
        </div>
      ))}
    </nav>
  )
}
