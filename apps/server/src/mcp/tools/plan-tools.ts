import {
  createLabelInput,
  createProjectInput,
  finishCycleInput,
  projectColors,
  startCycleInput,
  updateProjectInput,
} from '@tracker/contract'
import { z } from 'zod'
import { finishCycle } from '../../cycle/finish-cycle.ts'
import { startCycle } from '../../cycle/start-cycle.ts'
import { deleteProject } from '../../deleted/delete-project.ts'
import { listDocuments } from '../../document/list-documents.ts'
import { updateLabel } from '../../label/change-label.ts'
import { createLabel } from '../../label/create-label.ts'
import { createProject, updateProject } from '../../project/change-project.ts'
import { describePlace, describeProject } from '../place/describe-place.ts'
import { findByName, findPerson } from '../place/find-by-name.ts'
import { chooseTeam, type Place, requireOpenCycle } from '../place/load-place.ts'
import { answer, changes, name, reads, removes, type ToolKit, teamCode } from './tool-kit.ts'

const readToday = () => new Date().toISOString().slice(0, 10)
const lead = name.nullable().optional().describe('The name of the person leading it, or null')
const labelColor = createLabelInput.shape.color.optional()

function findLead(place: Place, wanted?: string | null) {
  if (!wanted) return wanted
  const people = place.people.filter(({ agentId }) => !agentId)
  return findPerson(people, wanted).id
}

export function addPlanTools({ server, database, actor, loadPlace }: ToolKit) {
  server.registerTool(
    'read_workspace',
    {
      title: 'Look around the workspace',
      description: 'The teams and their cycles, projects, labels, people and today’s date.',
      inputSchema: z.object({}),
      annotations: reads,
    },
    () => answer(async () => describePlace(await loadPlace(), actor, readToday())),
  )

  server.registerTool(
    'read_project',
    {
      title: 'Read a project',
      description: 'The details, progress and docs of a project. Use list_issues for its issues.',
      inputSchema: z.object({ project: name }),
      annotations: reads,
    },
    ({ project }) =>
      answer(async () => {
        const place = await loadPlace()
        const found = findByName(place.projects, 'project', project)
        const docs = await listDocuments(database, found.id)
        return {
          ...describeProject(found, place),
          link: `${place.home}/projects/${found.id}`,
          docs: docs.map(({ id, title, kind, isPinned, updatedAt }) => ({
            doc: id,
            title,
            kind,
            isPinned,
            updatedAt,
          })),
        }
      }),
  )

  server.registerTool(
    'create_project',
    {
      title: 'Start a project',
      description: 'Make a project to group issues and docs that share a goal.',
      inputSchema: createProjectInput.omit({ leadId: true }).extend({ lead }),
      annotations: changes,
    },
    ({ lead: wanted, ...input }) =>
      answer(async () => {
        const place = await loadPlace()
        const leadId = findLead(place, wanted)
        const { organizationId } = actor
        const created = await createProject(database, actor.id, organizationId, {
          ...input,
          leadId,
        })
        return { created: created.name, link: `${place.home}/projects/${created.id}` }
      }),
  )

  server.registerTool(
    'update_project',
    {
      title: 'Change a project',
      description: 'Leave out what stays the same.',
      inputSchema: updateProjectInput
        .omit({ leadId: true, name: true })
        .extend({ project: name, newName: updateProjectInput.shape.name, lead }),
      annotations: { ...changes, idempotentHint: true },
    },
    ({ project, newName, lead: wanted, ...input }) =>
      answer(async () => {
        const place = await loadPlace()
        const { id } = findByName(place.projects, 'project', project)
        await updateProject(database, actor.id, id, {
          ...input,
          ...(newName && { name: newName }),
          ...(wanted !== undefined && { leadId: findLead(place, wanted) }),
        })
        return 'Saved.'
      }),
  )

  server.registerTool(
    'start_cycle',
    {
      title: 'Start a cycle',
      description: 'A team runs one cycle at a time. Add issues to it with update_issue.',
      inputSchema: z.object({
        team: teamCode,
        startsOn: startCycleInput.shape.startsOn.optional().describe('Today, if left out'),
        weeks: startCycleInput.shape.weeks.default(2),
      }),
      annotations: changes,
    },
    ({ team, startsOn = readToday(), weeks }) =>
      answer(async () => {
        const { id } = chooseTeam(await loadPlace(), team)
        const started = await startCycle(database, actor.id, id, { startsOn, weeks })
        return `Cycle ${started.number} runs from ${started.startsOn} to ${started.endsOn}.`
      }),
  )

  server.registerTool(
    'finish_cycle',
    {
      title: 'Finish the cycle',
      description:
        'Closes the cycle a team is running. This cannot be undone, so only do it when a person asked you to.',
      inputSchema: z.object({
        team: teamCode,
        leftovers: finishCycleInput.shape.leftovers.describe('Where unfinished issues go'),
      }),
      annotations: { ...changes, destructiveHint: true },
    },
    ({ team, leftovers }) =>
      answer(async () => {
        const place = await loadPlace()
        const { id, number } = requireOpenCycle(place, chooseTeam(place, team).id)
        const today = readToday()
        const { next } = await finishCycle(database, actor.id, id, { today, leftovers })
        return `Cycle ${number} is finished.${next ? ` Cycle ${next.number} has started.` : ''}`
      }),
  )

  server.registerTool(
    'create_label',
    {
      title: 'Make a label',
      description: 'Labels are shared by every team. Check read_workspace first.',
      inputSchema: createLabelInput.extend({ color: labelColor }),
      annotations: changes,
    },
    ({ name: wanted, color }) =>
      answer(async () => {
        const { labels } = await loadPlace()
        const unused = projectColors.find((option) => labels.every((used) => used.color !== option))
        const { organizationId } = actor
        const label = { name: wanted, color: color ?? unused ?? 'pink' }
        const created = await createLabel(database, actor.id, organizationId, label)
        return { label: created.name, color: created.color }
      }),
  )

  server.registerTool(
    'update_label',
    {
      title: 'Change a label',
      description: 'Rename a label or change its color, everywhere it is used.',
      inputSchema: z.object({
        label: name,
        newName: createLabelInput.shape.name.optional(),
        color: labelColor,
      }),
      annotations: { ...changes, idempotentHint: true },
    },
    ({ label, newName, color }) =>
      answer(async () => {
        const { id } = findByName((await loadPlace()).labels, 'label', label)
        await updateLabel(database, actor.id, id, { name: newName, color })
        return 'Saved.'
      }),
  )

  server.registerTool(
    'delete_project',
    {
      title: 'Delete a project',
      description:
        'Deletes a project and its docs. Its issues stay with their team. Only when a person asked for it. People can restore it for a while.',
      inputSchema: z.object({ project: name }),
      annotations: removes,
    },
    ({ project }) =>
      answer(async () => {
        const { id } = findByName((await loadPlace()).projects, 'project', project)
        await deleteProject(database, actor.id, id)
        return 'Deleted.'
      }),
  )
}
