import { createProjectInput, updateProjectInput } from '@tracker/contract'
import { z } from 'zod'
import { deleteProject, restoreProject } from '../../deleted/delete-project.ts'
import { createProject, updateProject } from '../../project/change-project.ts'
import { defineEndpoint } from '../request/endpoint.ts'
import { everything, id, listOf } from '../request/shapes.ts'
import { projectShape, readProject, readProjects } from './project-shape.ts'

const group = 'Projects'
const params = z.object({ project: id })
export const projectEndpoints = [
  defineEndpoint({
    method: 'get',
    path: '/projects',
    name: 'listProjects',
    about: 'Lists every project, newest first',
    group,
    answer: listOf(projectShape),
    run: async (caller) => everything(await readProjects(caller)),
  }),
  defineEndpoint({
    method: 'post',
    path: '/projects',
    name: 'createProject',
    about: 'Creates a project',
    group,
    body: z.strictObject(createProjectInput.shape),
    answer: projectShape,
    isNew: true,
    run: async ({ body, ...caller }) => {
      const { id: userId, organizationId } = caller.actor
      const created = await createProject(caller.database, userId, organizationId, body)
      return readProject(caller, created.id)
    },
  }),
  defineEndpoint({
    method: 'get',
    path: '/projects/{project}',
    name: 'getProject',
    about: 'Reads one project',
    group,
    params,
    answer: projectShape,
    run: ({ params: { project }, ...caller }) => readProject(caller, project),
  }),
  defineEndpoint({
    method: 'patch',
    path: '/projects/{project}',
    name: 'updateProject',
    about: 'Changes the fields you send and leaves the rest',
    group,
    params,
    body: z.strictObject(updateProjectInput.shape),
    answer: projectShape,
    run: async ({ params: { project }, body, ...caller }) => {
      await updateProject(caller.database, caller.actor.id, project, body)
      return readProject(caller, project)
    },
  }),
  defineEndpoint({
    method: 'delete',
    path: '/projects/{project}',
    name: 'deleteProject',
    about: 'Deletes a project. It can be restored for 30 days',
    group,
    params,
    run: async ({ params: { project }, database, actor }) => {
      await deleteProject(database, actor.id, project)
    },
  }),
  defineEndpoint({
    method: 'post',
    path: '/projects/{project}/restore',
    name: 'restoreProject',
    about: 'Brings a deleted project back',
    group,
    params,
    answer: projectShape,
    run: async ({ params: { project }, ...caller }) => {
      await restoreProject(caller.database, caller.actor.id, project)
      return readProject(caller, project)
    },
  }),
]
