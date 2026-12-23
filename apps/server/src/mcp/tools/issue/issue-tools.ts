import { passIssueInput } from '@tracker/contract'
import { z } from 'zod'
import { listMoves } from '../../../issue/read/list-moves.ts'
import { describeIssue, nameIssue, summarizeIssue } from '../../place/describe-issue.ts'
import { editIssue, editIssueInput } from '../../turn/edit-issue.ts'
import { removeIssue } from '../../turn/remove-issue.ts'
import { startIssue, startIssueInput } from '../../turn/start-issue.ts'
import { passToPerson } from '../../turn/take-turn.ts'
import {
  answer,
  changes,
  issueFormatting,
  issueName,
  reads,
  removes,
  type ToolKit,
} from '../tool-kit.ts'
import { filterIssues, filterIssuesInput } from './filter-issues.ts'

export function addIssueTools({ server, database, actor, loadPlace }: ToolKit) {
  server.registerTool(
    'list_my_moves',
    {
      title: 'List my moves',
      description:
        'The open issues that are your move, longest wait first, with what to do next. The ones with waitingOn can only start when those issues are done.',
      inputSchema: z.object({}),
      annotations: reads,
    },
    () =>
      answer(async () => {
        const [{ yours, notYet }, place] = await Promise.all([
          listMoves(database, actor.organizationId, actor.id),
          loadPlace(),
        ])
        const moves = [...yours, ...notYet]
        if (moves.length === 0) return 'Nothing is waiting for you.'
        return moves.map(({ issue }) => summarizeIssue(issue, place))
      }),
  )

  server.registerTool(
    'list_issues',
    {
      title: 'List issues',
      description: 'Issues that match every filter you give, newest first. At most 100.',
      inputSchema: filterIssuesInput,
      annotations: reads,
    },
    (filters) =>
      answer(async () => {
        const place = await loadPlace()
        const found = await filterIssues(database, actor, place, filters)
        if (found.length === 0) return 'No issues match.'
        return found.map((issue) => summarizeIssue(issue, place))
      }),
  )

  server.registerTool(
    'read_issue',
    {
      title: 'Read an issue',
      description:
        'Everything about one issue: description, whose move, sub-issues, files and activity. Use read_image to look at the pictures in its text, and read_file to open its files.',
      inputSchema: z.object({ issue: issueName }),
      annotations: reads,
    },
    ({ issue }) => answer(async () => describeIssue(database, await loadPlace(), issue)),
  )

  server.registerTool(
    'create_issue',
    {
      title: 'Create an issue',
      description: `Write down new work, after searching for an issue that already covers it. It goes to the backlog with no one’s move, unless you put it in the cycle or give it to a person. The description is ${issueFormatting}`,
      inputSchema: startIssueInput,
      annotations: changes,
    },
    (input) =>
      answer(async () => {
        const place = await loadPlace()
        const created = await startIssue(database, actor, place, input)
        return { created: nameIssue(place, created) }
      }),
  )

  server.registerTool(
    'update_issue',
    {
      title: 'Change an issue',
      description:
        'Change the status, title, description, priority, labels, project, cycle, due date, the issue it is part of, the issues it waits on, how often it repeats, or what the roadmap shows. Leave out what stays the same. Mark an issue as done only when a person asked you to.',
      inputSchema: editIssueInput.extend({ issue: issueName }),
      annotations: { ...changes, idempotentHint: true },
    },
    ({ issue, ...input }) =>
      answer(async () => {
        await editIssue(database, actor, await loadPlace(), issue, input)
        return 'Saved.'
      }),
  )

  server.registerTool(
    'pass_issue',
    {
      title: 'Pass the issue to a person',
      description:
        'Make it a person’s move. It lands on their Your move page with your note. Without a name it goes back to whoever passed it on.',
      inputSchema: z.object({
        issue: issueName,
        note: passIssueInput.shape.nextStep
          .unwrap()
          .min(1)
          .describe('What you did and what they need to do next, up to 500 characters'),
        to: z.string().trim().min(1).optional().describe('The name of a person'),
      }),
      annotations: changes,
    },
    ({ issue, note, to }) => answer(() => passToPerson(database, actor, issue, { note, to })),
  )

  server.registerTool(
    'delete_issue',
    {
      title: 'Delete an issue',
      description:
        'Deletes an issue and its sub-issues. Only when a person asked for it, or to clean up your own mistake. People can restore it for a while.',
      inputSchema: z.object({ issue: issueName }),
      annotations: removes,
    },
    ({ issue }) =>
      answer(async () => {
        await removeIssue(database, actor, issue)
        return 'Deleted.'
      }),
  )
}
