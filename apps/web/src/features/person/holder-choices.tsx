import { listHolders, type Person } from '@tracker/client'
import { Avatar } from '../../shared/ui/avatar.tsx'

export const chooseHolder = (people: Person[], userId: string, teamId: string) => [
  ...listHolders(people, [teamId]).map((person) => ({
    value: person.id as string | null,
    label: person.id === userId ? 'You' : person.name,
    mark: <Avatar person={person} />,
  })),
  { value: null, label: 'No one yet', mark: <Avatar /> },
]
