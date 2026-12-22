import { createLabelInput, projectColors, updateLabelInput } from '@tracker/contract'
import { asc, eq, label } from '@tracker/database'
import { z } from 'zod'
import { deleteLabel, updateLabel } from '../../label/change-label.ts'
import { createLabel } from '../../label/create-label.ts'
import { defineEndpoint } from '../request/endpoint.ts'
import { everything, id, listOf } from '../request/shapes.ts'

const group = 'Labels'
const params = z.object({ label: id })

const labelShape = z
  .object({ id, name: z.string(), color: z.enum(projectColors) })
  .meta({ id: 'Label' })

export const labelEndpoints = [
  defineEndpoint({
    method: 'get',
    path: '/labels',
    name: 'listLabels',
    about: 'Lists every label by name',
    group,
    answer: listOf(labelShape),
    run: async ({ database, actor }) =>
      everything(
        await database
          .select()
          .from(label)
          .where(eq(label.organizationId, actor.organizationId))
          .orderBy(asc(label.name)),
      ),
  }),
  defineEndpoint({
    method: 'post',
    path: '/labels',
    name: 'createLabel',
    about: 'Creates a label, or answers with the one that already has this name',
    group,
    body: z.strictObject(createLabelInput.shape),
    answer: labelShape,
    isNew: true,
    run: ({ body, database, actor }) => createLabel(database, actor.id, actor.organizationId, body),
  }),
  defineEndpoint({
    method: 'patch',
    path: '/labels/{label}',
    name: 'updateLabel',
    about: 'Renames or recolors a label',
    group,
    params,
    body: z.strictObject(updateLabelInput.shape),
    answer: labelShape,
    run: ({ params: { label: labelId }, body, database, actor }) =>
      updateLabel(database, actor.id, labelId, body),
  }),
  defineEndpoint({
    method: 'delete',
    path: '/labels/{label}',
    name: 'deleteLabel',
    about: 'Deletes a label for good and takes it off every issue',
    group,
    params,
    run: async ({ params: { label: labelId }, database, actor }) => {
      await deleteLabel(database, actor.id, labelId)
    },
  }),
]
