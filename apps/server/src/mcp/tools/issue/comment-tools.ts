import { findMentionedIds, showMentions } from '@tracker/contract'
import { z } from 'zod'
import { addComment } from '../../../issue/comment/add-comment.ts'
import { listMentions } from '../../../issue/mention/list-mentions.ts'
import { nameIssue } from '../../place/describe-issue.ts'
import { linkMentions } from '../../turn/link-mentions.ts'
import { takeTurn } from '../../turn/take-turn.ts'
import { answer, changes, issueFormatting, issueName, reads, type ToolKit } from '../tool-kit.ts'

export function addCommentTools({ server, database, actor, loadPlace }: ToolKit) {
  server.registerTool(
    'add_comment',
    {
      title: 'Add a comment',
      description: `Leave a comment on an issue. Write @ and a name, like @Theo, to ask someone a question without passing them the issue. They are told right away, so mention people only when they need to see it. ${issueFormatting}`,
      inputSchema: z.object({ issue: issueName, text: z.string().trim().min(1).max(10_000) }),
      annotations: changes,
    },
    ({ issue, text }) =>
      answer(async () => {
        const place = await loadPlace()
        const people = place.people.filter(({ id, agentId }) => !agentId && id !== actor.id)
        const linked = linkMentions(text, people)
        await takeTurn(database, actor, issue, (transaction, { id }) =>
          addComment(transaction, actor.id, id, linked),
        )
        const mentionedIds = findMentionedIds(linked)
        const told = people.filter(({ id }) => mentionedIds.includes(id)).map(({ name }) => name)
        return told.length > 0 ? `Comment added. It mentions ${told.join(', ')}.` : 'Comment added.'
      }),
  )

  if (actor.agent) return
  server.registerTool(
    'list_my_mentions',
    {
      title: 'List my mentions',
      description:
        'Comments where someone mentioned the person you work for, and is still waiting for an answer. A comment on the issue answers them.',
      inputSchema: z.object({}),
      annotations: reads,
    },
    () =>
      answer(async () => {
        const [mentions, place] = await Promise.all([
          listMentions(database, actor.organizationId, actor.id),
          loadPlace(),
        ])
        if (mentions.length === 0) return 'Nobody is waiting for an answer.'
        return mentions.map((mention) => ({
          issue: nameIssue(place, mention).name,
          title: mention.title,
          who: place.people.find(({ id }) => id === mention.actorId)?.name ?? 'Someone who left',
          text: showMentions(mention.text),
          at: mention.createdAt,
        }))
      }),
  )
}
