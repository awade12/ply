// Every Linear team becomes its own team here, unless one with the same code or name already exists.
// Teams that stay behind keep their choice, in case they're picked again.
import { chooseTeamCode, type LinearIssue, shortenTeamCode } from '@tracker/contract'
import { useState } from 'react'
import type { Team } from '../../../team/workspace-queries.ts'

export const newTeam = 'new'

export type LinearTeam = { name: string; code: string; count: number }

export function useTeamMatches(source: LinearIssue[], teams: Team[], startTeam?: string) {
  const [chosen, setChosen] = useState<Record<string, string>>({})
  const [leftOut, setLeftOut] = useState<string[]>([])
  const groups = Map.groupBy(source, ({ teamCode }) => teamCode)
  const linearTeams: LinearTeam[] = [...groups].map(([code, issues]) => ({
    code,
    name: issues[0]?.team ?? code,
    count: issues.length,
  }))

  const isPicked = ({ code }: LinearTeam) => !leftOut.includes(code)
  const pickedTeams = linearTeams.filter(isPicked)

  function guessTeam({ name, code }: LinearTeam) {
    const found =
      teams.find((team) => team.code === shortenTeamCode(code)) ??
      teams.find((team) => team.name.toLowerCase() === name.toLowerCase()) ??
      teams.find((team) => linearTeams.length === 1 && team.code === startTeam)
    return found?.id ?? newTeam
  }

  const usedCodes = teams.map(({ code }) => code)
  const newCodes = new Map<string, string>()
  for (const { code } of pickedTeams) {
    const newCode = chooseTeamCode(code, usedCodes)
    usedCodes.push(newCode)
    newCodes.set(code, newCode)
  }

  const readTeam = (team: LinearTeam) => chosen[team.code] ?? guessTeam(team)

  return {
    linearTeams,
    pickedTeams,
    isPicked,
    readTeam,
    readNewCode: ({ code }: LinearTeam) => newCodes.get(code) ?? code,
    matchTeam: ({ code }: LinearTeam, choice: string) => setChosen({ ...chosen, [code]: choice }),
    pickTeam: ({ code }: LinearTeam, isWanted: boolean) =>
      setLeftOut(isWanted ? leftOut.filter((each) => each !== code) : [...leftOut, code]),
    pickAll: (isWanted: boolean) => setLeftOut(isWanted ? [] : linearTeams.map(({ code }) => code)),
  }
}
