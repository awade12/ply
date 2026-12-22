import { saveTemplateInput } from '@tracker/contract'
import { z } from 'zod'
import { deleteTemplate, saveAsTemplate } from '../../../template/change-template.ts'
import { findIssue } from '../../place/find-issue.ts'
import { chooseTemplate } from '../../place/load-place.ts'
import { answer, changes, issueName, name, removes, type ToolKit, teamCode } from '../tool-kit.ts'

export function addTemplateTools({ server, database, actor, loadPlace }: ToolKit) {
  server.registerTool(
    'save_template',
    {
      title: 'Save an issue as a template',
      description:
        'Keeps a copy of an issue and its sub-issues, with checklists cleared, so create_issue can start from it. The issue itself stays as it is.',
      inputSchema: z.object({ issue: issueName, name: saveTemplateInput.shape.name }),
      annotations: changes,
    },
    ({ issue, name: wanted }) =>
      answer(async () => {
        const { id } = await findIssue(database, actor.organizationId, issue)
        const saved = await saveAsTemplate(database, actor.id, id, wanted)
        return `Saved as the template ${saved.name}.`
      }),
  )

  server.registerTool(
    'delete_template',
    {
      title: 'Delete a template',
      description:
        'Deletes a template for good. Only when a person asked for it. Issues made from it stay.',
      inputSchema: z.object({ name, team: teamCode }),
      annotations: removes,
    },
    ({ name: wanted, team }) =>
      answer(async () => {
        const place = await loadPlace()
        await deleteTemplate(database, actor.id, chooseTemplate(place, wanted, team).id)
        return 'Deleted.'
      }),
  )
}
