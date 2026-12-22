// Part of the public API: messages can gain fields and types, but nothing here may be removed or change meaning.
import { z } from 'zod'
import { commentShape } from '../../public-api/issue/comment-shape.ts'
import { issueShape } from '../../public-api/issue/issue-shape.ts'
import { cycleShape } from '../../public-api/plan/cycle-shape.ts'
import { projectShape } from '../../public-api/plan/project-shape.ts'
import { id, moment, personId } from '../../public-api/request/shapes.ts'

const issueData = z.object({ issue: issueShape })
const projectData = z.object({ project: projectShape })
const cycleData = z.object({ cycle: cycleShape })

const envelope = {
  id: id.describe('Stays the same when a message is sent again'),
  createdAt: moment,
  text: z.string().describe('What happened, in one line for people'),
  actor: z.object({ id: personId, name: z.string() }).nullable(),
  through: z.string().nullable().describe('The app or key that did it for that person'),
}

const defineMessage = <Type extends string, Data extends z.ZodType>(
  type: Type,
  about: string,
  data: Data,
) => ({ type, about, shape: z.object({ ...envelope, type: z.literal(type), data }) })

export const messages = [
  defineMessage(
    'move.started',
    'It became someone’s move, because they got the issue or it stopped waiting',
    issueData,
  ),
  defineMessage('issue.created', 'Someone created an issue', issueData),
  defineMessage(
    'issue.updated',
    'Someone changed or passed an issue. changed lists the fields',
    issueData.extend({ changed: z.array(z.string()) }),
  ),
  defineMessage(
    'issue.deleted',
    'Someone deleted an issue',
    z.object({ issue: issueShape.pick({ id: true, key: true }) }),
  ),
  defineMessage('issue.restored', 'Someone brought an issue back', issueData),
  defineMessage(
    'comment.created',
    'Someone commented on an issue',
    issueData.extend({ comment: commentShape }),
  ),
  defineMessage('project.created', 'Someone created a project', projectData),
  defineMessage('project.updated', 'Someone changed a project', projectData),
  defineMessage(
    'project.deleted',
    'Someone deleted a project',
    z.object({ project: projectShape.pick({ id: true, name: true }) }),
  ),
  defineMessage('project.restored', 'Someone brought a project back', projectData),
  defineMessage('cycle.started', 'A team started a cycle', cycleData),
  defineMessage('cycle.finished', 'A team finished a cycle', cycleData),
  defineMessage('test', 'Someone pressed "Send a test" in Settings', z.object({})),
] as const

export type MessageType = (typeof messages)[number]['type']
export type Message = z.input<(typeof messages)[number]['shape']>
