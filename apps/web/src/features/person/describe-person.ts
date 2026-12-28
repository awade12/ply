// Someone limited to some teams can't hold issues of the others, or be mentioned there.
import type { Person } from '../team/workspace-queries.ts'

export const shortenName = ({ name, isAgent }: Pick<Person, 'name' | 'isAgent'>) =>
  isAgent ? name : (name.split(' ')[0] ?? name)

const canSee = ({ teamIds }: Person, wanted: string[]) =>
  !teamIds || wanted.every((id) => teamIds.includes(id))

export const listMentionable = (people: Person[], userId: string, teamId: string) =>
  people.filter((person) => !person.isAgent && person.id !== userId && canSee(person, [teamId]))

export const listHolders = (people: Person[], teamIds: string[]) =>
  people.filter((person) => person.isConnected && canSee(person, teamIds))
