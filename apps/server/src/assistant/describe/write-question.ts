import type { ChatQuestion } from '@tracker/contract'
import type { Database } from '@tracker/database'
import type { Viewer } from '../../account/limit/team-limit.ts'
import { findDocTitles, findIssueTitle } from './find-titles.ts'
import { type Call, readFields } from './read-messages.ts'

type Asked = { call: Call; title: string; database: Database; viewer: Viewer }

const maxDetail = 600

const spellOut = (field: string) => {
  const words = field.replace(/([A-Z])/g, ' $1').toLowerCase()
  return words.charAt(0).toUpperCase() + words.slice(1)
}

const writeValue = (value: unknown) => {
  const text = typeof value === 'string' ? value : JSON.stringify(value)
  return text.length > maxDetail ? `${text.slice(0, maxDetail)}…` : text
}

const describeFields = (fields: Record<string, unknown>, left: string[]) =>
  Object.entries(fields)
    .filter(([field]) => !left.includes(field))
    .map(([field, value]) => ({ label: spellOut(field), text: writeValue(value) }))

export async function writeQuestion(asked: Asked): Promise<ChatQuestion> {
  const { call, title, database, viewer } = asked
  const { id, name } = call
  const fields = readFields(call)
  const readField = (field: string) => String(fields[field] ?? '')
  const issueName = readField('issue').trim().toUpperCase()
  const issueTitle = issueName && (await findIssueTitle(database, viewer, issueName))
  const fullIssue = issueTitle ? `${issueName}, “${issueTitle}”` : issueName
  const docTitle = (await findDocTitles(database, viewer, [call])).get(readField('doc'))
  const isDone = name === 'update_issue' && fields.status === 'done'

  if (name === 'delete_issue') {
    const text = `Delete ${fullIssue}? Its sub-issues go too.`
    return { id, text, details: [], yes: `Delete ${issueName}`, no: 'Keep it' }
  }
  if (name === 'delete_doc') {
    const text = `Delete “${docTitle ?? 'this doc'}”? The pages inside it go too.`
    return { id, text, details: [], yes: 'Delete it', no: 'Keep it' }
  }
  if (name === 'delete_project') {
    const text = `Delete the project “${readField('project')}” and its docs?`
    return { id, text, details: [], yes: 'Delete it', no: 'Keep it' }
  }
  if (isDone) {
    const details = describeFields(fields, ['issue', 'status'])
    return { id, text: `Mark ${fullIssue} as done?`, details, yes: 'Mark as done', no: 'Not yet' }
  }
  if (name === 'finish_cycle') {
    const text = 'Finish the cycle? This can’t be undone.'
    return { id, text, details: describeFields(fields, []), yes: 'Finish it', no: 'Not yet' }
  }
  const named = {
    ...fields,
    ...(issueName && { issue: fullIssue }),
    ...(docTitle && { doc: docTitle }),
  }
  const details = describeFields(named, [])
  return { id, text: `${title}?`, details, yes: 'Go ahead', no: 'Don’t' }
}
