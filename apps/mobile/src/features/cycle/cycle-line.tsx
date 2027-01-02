import { describeTimeLeft, type Team } from '@tracker/client'
import { router } from 'expo-router'
import { PlaceLine } from '../../shared/page/place-line.tsx'
import { useCycles } from './use-cycles.ts'

export function CycleLine({ team }: { team: Team }) {
  const { data: cycles, cycle } = useCycles(team)
  if (!team.hasCycles || !cycles) return null
  const left = cycle && describeTimeLeft(cycle)
  return (
    <PlaceLine
      icon="cycle"
      name={cycle ? `Cycle ${cycle.number}` : 'Start a cycle'}
      text={left?.text}
      tone={left?.isOver ? 'text-stuck' : undefined}
      onPress={() => router.push({ pathname: '/cycle/[team]', params: { team: team.code } })}
    />
  )
}
