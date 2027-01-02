import { useMutation, useQueryClient } from '@tanstack/react-query'
import { modelChoices, readJson } from '@tracker/client'
import { type ChatModel, chatModels } from '@tracker/contract'
import { assistantQuery } from '../../../shared/data/queries.ts'
import { useWork } from '../../../shared/data/work.tsx'
import { ChoiceSheet } from '../../../shared/sheet/choice-sheet.tsx'

const choices = modelChoices.map(({ model, hint }) => ({
  value: model,
  label: chatModels[model],
  hint,
}))

type ModelSheetProps = { model: ChatModel; isOpen: boolean; onClose: () => void }

export function ModelSheet({ model, isOpen, onClose }: ModelSheetProps) {
  const { api, workspace } = useWork()
  const client = useQueryClient()
  const change = useMutation({
    mutationKey: ['model'],
    mutationFn: (next: ChatModel) =>
      readJson(
        api.workspaces[':organizationId'].assistant.$patch({
          param: { organizationId: workspace.id },
          json: { model: next },
        }),
      ),
    onSuccess: (settings) =>
      client.setQueryData(assistantQuery(api, workspace.id).queryKey, settings),
  })
  return (
    <ChoiceSheet
      title="Who answers"
      isOpen={isOpen}
      choices={choices}
      selected={[model]}
      onClose={onClose}
      onChoose={(next) => {
        change.mutate(next)
        onClose()
      }}
    />
  )
}
