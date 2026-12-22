import { createTemplateInput, templateIssue, updateTemplateInput } from '@tracker/contract'
import { z } from 'zod'
import { createTemplate, deleteTemplate, updateTemplate } from '../../template/change-template.ts'
import { listTemplates } from '../../template/list-templates.ts'
import { defineEndpoint } from '../request/endpoint.ts'
import { everything, id, listOf } from '../request/shapes.ts'

const group = 'Templates'
const params = z.object({ template: id })

const templateShape = z
  .object({ id, teamId: id, name: z.string(), issue: templateIssue })
  .meta({ id: 'Template' })

export const templateEndpoints = [
  defineEndpoint({
    method: 'get',
    path: '/templates',
    name: 'listTemplates',
    about: 'Lists every template by name',
    group,
    answer: listOf(templateShape),
    run: async ({ database, actor }) =>
      everything(await listTemplates(database, actor.organizationId)),
  }),
  defineEndpoint({
    method: 'post',
    path: '/templates',
    name: 'createTemplate',
    about: 'Creates a template for a team',
    group,
    body: z.strictObject({ teamId: id, ...createTemplateInput.shape }),
    answer: templateShape,
    isNew: true,
    run: ({ body: { teamId, ...input }, database, actor }) =>
      createTemplate(database, actor.id, teamId, input),
  }),
  defineEndpoint({
    method: 'patch',
    path: '/templates/{template}',
    name: 'updateTemplate',
    about: 'Renames a template, or replaces its issue',
    group,
    params,
    body: z.strictObject(updateTemplateInput.shape),
    answer: templateShape,
    run: ({ params: { template }, body, database, actor }) =>
      updateTemplate(database, actor.id, template, body),
  }),
  defineEndpoint({
    method: 'delete',
    path: '/templates/{template}',
    name: 'deleteTemplate',
    about: 'Deletes a template for good. Issues made from it stay',
    group,
    params,
    run: async ({ params: { template }, database, actor }) => {
      await deleteTemplate(database, actor.id, template)
    },
  }),
]
