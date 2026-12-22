// Linear allows longer team codes than we do, so a long one is cut short.
import { createTeamInput } from '../workspace/team.ts'

const longestCode = 5
const isTeamCode = (code: string) => createTeamInput.shape.code.safeParse(code).success

export const splitIssueKey = (key: string) => {
  const dash = key.lastIndexOf('-')
  return { teamCode: key.slice(0, dash), number: Number(key.slice(dash + 1)) }
}

export function shortenTeamCode(linearCode: string) {
  const code = linearCode.toUpperCase().slice(0, longestCode)
  return isTeamCode(code) ? code : `T${code}`.slice(0, longestCode)
}

export function chooseTeamCode(linearCode: string, usedCodes: string[]) {
  const wanted = shortenTeamCode(linearCode)
  let code = wanted
  for (let count = 2; usedCodes.includes(code); count += 1) {
    code = `${wanted.slice(0, longestCode - `${count}`.length)}${count}`
  }
  return code
}
