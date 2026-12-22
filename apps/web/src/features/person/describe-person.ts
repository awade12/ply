import type { Person } from '../team/workspace-queries.ts'

export const shortenName = ({ name, isAgent }: Pick<Person, 'name' | 'isAgent'>) =>
  isAgent ? name : (name.split(' ')[0] ?? name)

export const listMentionable = (people: Person[], userId: string) =>
  people.filter(({ id, isAgent }) => !isAgent && id !== userId)

export const listHolders = (people: Person[]) => people.filter(({ isConnected }) => isConnected)
