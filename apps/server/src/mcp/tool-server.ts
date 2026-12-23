import { McpServer } from '@modelcontextprotocol/server'
import type { Database } from '@tracker/database'
import type { Storage } from '../file/storage.ts'
import type { Actor } from './actor.ts'
import { loadPlace } from './place/load-place.ts'
import { addArrangeTools } from './tools/doc/arrange-tools.ts'
import { addBoardTools } from './tools/doc/board-tools.ts'
import { addDocTools } from './tools/doc/doc-tools.ts'
import { addFileTools } from './tools/file-tools.ts'
import { addCommentTools } from './tools/issue/comment-tools.ts'
import { addIssueTools } from './tools/issue/issue-tools.ts'
import { addSortTools } from './tools/issue/sort-tools.ts'
import { addTemplateTools } from './tools/issue/template-tools.ts'
import { addPlanTools } from './tools/plan-tools.ts'
import { addRecapTools } from './tools/recap-tools.ts'

export type ToolServerOptions = {
  database: Database
  storage: Storage | null
  address: string
  actor: Actor
}

const introduction =
  'This is Ply, an issue tracker where people and agents take turns. Every issue shows whose move it is.'

const forPerson = (
  name: string,
) => `You are working as ${name}, and everything you change is saved under their name.
- "My issues" and "my move" mean theirs. list_my_moves shows what is waiting for them, and list_my_mentions shows who asked them something.
- Mark an issue as done, finish a cycle or delete something only when they ask you to.
- When someone else holds an issue, check with them before you change it.
- When your work on an issue is finished, leave a comment that says what you did and how you checked it.`

const forAgent = `How to take your turn:
1. Call list_my_moves to see the issues that are waiting for you.
2. Call read_issue before you start. It has the description, what you were asked to do, and everything said so far.
3. Move the issue to in-progress while you work, and leave a comment when you learn something people should know.
4. Finish with pass_issue. Say what you did, how you checked it, and what the person should look at.

You can change an issue while it is your move or no one’s, never while it is someone else’s. Only a person can mark an issue as done. If you are stuck or unsure, pass the issue back with your question.`

const advice = `Read an issue before you work on it. The docs of its project, listed by read_project, often explain why.

When you find separate work, or are asked to write issues, call search first so you never make a duplicate. Keep one problem in each issue. If the team has a template for that kind of work, start from it.

When asked to sort a team, or to suggest answers for Sort, call list_unsorted and then suggest_sorting. Give work to people who are holding little, and suggest closing only what clearly no longer matters.

When asked for a recap, or to write one, call read_recap and then write_recap. Say what the finished work means for people, not what each issue was called.

Call read_workspace to learn the teams, templates, cycles, projects, labels and people. Everything is named the way people name it, like APP-12 or "Pay and ride". Only docs use an id.`

const describeWork = ({ agent, name }: Actor) =>
  [introduction, agent ? forAgent : forPerson(name), advice].join('\n\n')

export function createToolServer({ database, storage, address, actor }: ToolServerOptions) {
  const server = new McpServer(
    { name: 'ply', version: '1.0.0' },
    { instructions: describeWork(actor) },
  )
  const kit = {
    server,
    database,
    storage,
    actor,
    loadPlace: () => loadPlace(database, actor.organizationId, address),
  }
  addIssueTools(kit)
  addCommentTools(kit)
  addFileTools(kit)
  addSortTools(kit)
  addTemplateTools(kit)
  addPlanTools(kit)
  addRecapTools(kit)
  addDocTools(kit)
  addBoardTools(kit)
  addArrangeTools(kit)
  return server
}
