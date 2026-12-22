// Agents use names instead of ids, so a wrong name answers with the names that would have worked.
import { HTTPException } from 'hono/http-exception'

type Named = { name: string }

export const refuse = (message: string) => new HTTPException(422, { message })

export function findByName<Item extends Named>(items: Item[], kind: string, wanted: string) {
  const name = wanted.trim().toLowerCase()
  const [found, ...others] = items.filter((item) => item.name.toLowerCase() === name)
  if (found && others.length === 0) return found
  const names = items.map((item) => item.name).join(', ') || 'none yet'
  const problem = found ? `More than one ${kind} is called` : `No ${kind} is called`
  throw refuse(`${problem} ${wanted}. To choose from: ${names}`)
}

export function findPerson<Person extends Named>(people: Person[], wanted: string) {
  const name = wanted.trim().toLowerCase()
  const byFirstName = people.filter((person) => person.name.toLowerCase().split(' ')[0] === name)
  const isFullName = people.some((person) => person.name.toLowerCase() === name)
  const [found] = byFirstName
  if (found && byFirstName.length === 1 && !isFullName) return found
  return findByName(people, 'person', wanted)
}
