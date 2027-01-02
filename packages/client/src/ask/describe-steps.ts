import type { ChatStep } from '@tracker/contract'

const maxNamed = 4

const phrases: Record<string, (about: string) => string> = {
  search: (about) => `looked for “${about}”`,
  open_files: () => 'opened the files',
  read_workspace: () => 'looked at the workspace',
  list_my_moves: () => 'looked at your moves',
  list_my_mentions: () => 'looked at your mentions',
  list_issues: () => 'looked through the issues',
  list_unsorted: () => 'looked at what needs sorting',
  list_notes: () => 'looked through Notes',
  list_deleted_docs: () => 'looked at deleted docs',
  read_recap: () => 'read the recap',
  read_image: () => 'looked at a picture',
  read_file: () => 'opened a file',
  add_file: (about) => `added a file to ${about}`,
  add_comment: (about) => `commented on ${about}`,
  react_to_comment: (about) => `reacted to a comment on ${about}`,
  pass_issue: (about) => `passed ${about} on`,
  suggest_sorting: () => 'suggested answers for Sort',
  write_recap: () => 'wrote the recap',
  arrange_doc: (about) => `moved ${about}`,
  restore_doc: (about) => `brought back ${about}`,
  create_board: (about) => `started the board ${about}`,
  draw_on_board: (about) => `drew on ${about}`,
  start_cycle: () => 'started a cycle',
  finish_cycle: () => 'finished the cycle',
  save_template: (about) => `saved ${about} as a template`,
}

const verbs: Record<string, string> = {
  read: 'read',
  create: 'made',
  update: 'changed',
  delete: 'deleted',
}

function describeStep({ tool, about, state }: ChatStep) {
  const [verb = '', ...thing] = tool.split('_')
  const name = about ?? `the ${thing.join(' ') || verb}`
  if (state === 'failed') return `had trouble with ${name}`
  if (state === 'declined') return `skipped ${name} because you said no`
  const known = Object.hasOwn(phrases, tool) ? phrases[tool] : undefined
  return known?.(name) ?? `${verbs[verb] ?? 'used'} ${name}`
}

export function describeSteps(steps: ChatStep[]) {
  const told = [...new Set(steps.map(describeStep))]
  const named = told.slice(0, maxNamed).join(', ')
  const rest = told.length - maxNamed
  const line = rest > 0 ? `${named} and ${rest} more` : named
  return line.charAt(0).toUpperCase() + line.slice(1)
}
