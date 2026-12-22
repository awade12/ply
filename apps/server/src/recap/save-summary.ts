// A new summary replaces the old one. It's about no single issue, so it never joins the history.
import { type Database, weekSummary } from '@tracker/database'
import { requireTeam } from '../account/access.ts'
import { announceChange, appName } from '../live/record-event.ts'

type Summary = { teamId: string; week: string; text: string }

export function saveSummary(database: Database, actorId: string, { teamId, week, text }: Summary) {
  return database.transaction(async (transaction) => {
    const { organizationId } = await requireTeam(transaction, teamId, actorId)
    const values = { text, actorId, through: appName.getStore() ?? null, createdAt: new Date() }
    await transaction
      .insert(weekSummary)
      .values({ teamId, week, ...values })
      .onConflictDoUpdate({ target: [weekSummary.teamId, weekSummary.week], set: values })
    await announceChange(transaction, { organizationId, teamId, kind: 'recap-written' })
  })
}
