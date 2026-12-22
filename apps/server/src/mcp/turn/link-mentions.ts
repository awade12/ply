// Apps write @Theo or @Theo Berg. Names inside code stay as they are, and so does a first name that two people share.
import { writeMention } from '@tracker/contract'

type Person = { id: string; name: string }

const keptParts = /(```[\s\S]*?(?:```|$)|`[^`\n]*`|\[@(?:\\.|[^\]\\\n])+\]\(person:[\w-]+\))/
const escapeName = (name: string) => name.replace(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`)

function nameEveryone(people: Person[]) {
  const names = [
    ...people.map((person) => ({ name: person.name, person })),
    ...people.map((person) => ({ name: person.name.split(' ')[0] ?? '', person })),
  ].map(({ name, person }) => ({ name: name.toLowerCase(), person }))
  const known = new Map<string, Person>()
  for (const { name } of names) {
    const [found, ...others] = new Set(
      names.filter((other) => other.name === name).map(({ person }) => person),
    )
    if (name && found && others.length === 0) known.set(name, found)
  }
  return known
}

export function linkMentions(text: string, people: Person[]) {
  const known = nameEveryone(people)
  if (known.size === 0) return text
  const names = [...known.keys()].sort((one, other) => other.length - one.length).map(escapeName)
  const written = new RegExp(
    String.raw`(?<![\p{L}\p{N}_@./])@(${names.join('|')})(?![\p{L}\p{N}_])`,
    'giu',
  )
  const link = (raw: string, name: string) => {
    const person = known.get(name.toLowerCase())
    return person ? writeMention({ personId: person.id, name: person.name }) : raw
  }
  return text
    .split(keptParts)
    .map((part, index) => (index % 2 === 1 ? part : part.replace(written, link)))
    .join('')
}
