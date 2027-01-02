import { router } from 'expo-router'

export const openIssue = (team: string, number: number) =>
  router.push({ pathname: '/issue/[team]/[number]', params: { team, number: String(number) } })
