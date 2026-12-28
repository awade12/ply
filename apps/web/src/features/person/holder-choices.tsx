import { Avatar } from '../../shared/ui/avatar.tsx'
import type { Person } from '../team/workspace-queries.ts'
import { listHolders } from './describe-person.ts'

export const chooseHolder = (people: Person[], userId: string, teamId: string) => [
  ...listHolders(people, [teamId]).map((person) => ({
    value: person.id as string | null,
    label: person.id === userId ? 'You' : person.name,
    mark: <Avatar person={person} />,
  })),
  { value: null, label: 'No one yet', mark: <Avatar /> },
]
