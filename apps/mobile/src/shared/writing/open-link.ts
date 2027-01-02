import { Linking } from 'react-native'
import { openIssue } from '../../features/issue/open-issue.ts'
import { openNote } from '../../features/notes/open-note.ts'

const issuePath = /^\/[^/]+\/([A-Z0-9]+)\/(\d+)(?:[?#]|$)/
const notePath = /^\/[^/]+\/(?:notes|projects\/[^/]+\/docs)\?(?:.*&)?doc=([0-9a-f-]{36})/

export function openLink(href: string, address: string) {
  const path = href.startsWith(address) ? href.slice(address.length) : href
  const [, team, number] = path.match(issuePath) ?? []
  const [, note] = path.match(notePath) ?? []
  if (note) openNote(note)
  else if (team && number) openIssue(team, Number(number))
  else if (/^(https?|mailto):/.test(href)) void Linking.openURL(href)
  else if (href.startsWith('/')) void Linking.openURL(`${address}${href}`)
}
