// Someone limited to some teams only hears about those. Events are checked one after another, so they keep their order.
import type { LiveEvent } from '@tracker/contract'
import { and, type Database, eq, project } from '@tracker/database'
import {
  canSeeTeam,
  findTeamLimit,
  isProjectSeen,
  type Viewer,
} from '../../account/limit/team-limit.ts'

const isAboutNotes = ({ kind, projectId }: LiveEvent) =>
  !projectId && (kind.startsWith('document-') || kind === 'board-turn')

export function chooseEvents(
  database: Database,
  viewer: Viewer,
  send: (event: LiveEvent) => Promise<void>,
) {
  let teamIds: string[] | null = []
  const readLimit = async () => {
    teamIds = await findTeamLimit(database, viewer)
  }
  let last = readLimit().catch(console.error)

  async function pass(event: LiveEvent) {
    if (/^(member|team)-/.test(event.kind)) await readLimit()
    if (event.teamId && !canSeeTeam(teamIds, event.teamId)) return
    if (teamIds && isAboutNotes(event)) return
    if (teamIds && event.projectId && !event.teamId) {
      const isSeen = and(eq(project.id, event.projectId), isProjectSeen(viewer.id))
      if (!(await database.$count(project, isSeen))) return
    }
    await send(event)
  }

  return (event: LiveEvent) => {
    last = last.then(() => pass(event)).catch(console.error)
  }
}
