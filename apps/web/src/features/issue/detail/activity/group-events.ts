// Small updates between comments fold into their latest one. Comments and passes with a message always stay visible.
import type { IssueEvent } from '../../data/issue-queries.ts'

export type EventGroup = { latest: IssueEvent; earlier: IssueEvent[] }

const isMessage = ({ kind, detail }: IssueEvent) =>
  kind === 'commented' || (kind === 'issue-passed' && Boolean(detail.nextStep))

export function groupEvents(events: IssueEvent[]) {
  const groups: EventGroup[] = []
  for (const event of events) {
    const previous = groups.at(-1)
    if (!previous || isMessage(event) || isMessage(previous.latest)) {
      groups.push({ latest: event, earlier: [] })
    } else {
      groups[groups.length - 1] = {
        latest: event,
        earlier: [...previous.earlier, previous.latest],
      }
    }
  }
  return groups
}
