import { Icon } from '../../shared/ui/icon.tsx'
import type { Cycle } from './cycles-query.ts'

export const chooseCycle = ({ id, number }: Cycle) => [
  {
    value: id as string | null,
    label: `Cycle ${number}`,
    mark: <Icon name="cycle" className="text-ink-soft" />,
  },
  {
    value: null,
    label: 'No cycle',
    mark: <Icon name="cycle" className="text-ink-muted opacity-60" />,
  },
]
