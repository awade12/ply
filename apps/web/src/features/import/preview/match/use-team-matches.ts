// Every Linear team becomes its own team here, unless one with the same code or name already exists.
import { chooseTeamCode, type LinearIssue, shortenTeamCode } from '@tracker/contract'
import { useState } from 'react'
import type { Team } from '../../../team/workspace-queries.ts'

export const newTeam = 'new'

export type LinearTeam = { name: string; code: string; count: number }

export function useTeamMatches(source: LinearIssue[], teams: Team[], startTeam?: string) {
  const [chosen, setChosen] = useState<Record<string, string | null>>({})
  const groups = Map.groupBy(source, ({ teamCode }) => teamCode)
  const linearTeams: LinearTeam[] = [...groups].map(([code, issues]) => ({
    code,
    name: issues[0]?.team ?? code,
    count: issues.length,
  }))

  function guessTeam({ name, code }: LinearTeam) {
    const found =
      teams.find((team) => team.code === shortenTeamCode(code)) ??
      teams.find((team) => team.name.toLowerCase() === name.toLowerCase()) ??
      teams.find((team) => linearTeams.length === 1 && team.code === startTeam)
    return found?.id ?? newTeam
  }

  const usedCodes = teams.map(({ code }) => code)
  const newCodes = new Map<string, string>()
  for (const { code } of linearTeams) {
    const newCode = chooseTeamCode(code, usedCodes)
    usedCodes.push(newCode)
    newCodes.set(code, newCode)
  }

  const readTeam = (team: LinearTeam) => {
    const choice = chosen[team.code]
    return choice === undefined ? guessTeam(team) : choice
  }

  return {
    linearTeams,
    readTeam,
    readNewCode: ({ code }: LinearTeam) => newCodes.get(code) ?? code,
    matchTeam: ({ code }: LinearTeam, choice: string | null) =>
      setChosen({ ...chosen, [code]: choice }),
  }
}
