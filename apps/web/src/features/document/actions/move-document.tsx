import { Button } from '../../../shared/ui/button.tsx'
import { ChoiceMenu } from '../../../shared/ui/choice-menu.tsx'
import { Icon } from '../../../shared/ui/icon.tsx'
import type { Workspace } from '../../team/workspace-queries.ts'
import { useMoveDocument } from './use-move-document.tsx'

export const tightOnPhones = '@max-xl:px-1.5'

type MoveDocumentProps = { documentId: string; projectId: string; workspace: Workspace }

export function MoveDocument({ documentId, projectId, workspace }: MoveDocumentProps) {
  const { places, move } = useMoveDocument({ documentId, projectId, workspace })
  return (
    <>
      <ChoiceMenu
        trigger={
          <Button look="bare" className={tightOnPhones} disabled={move.isPending}>
            <Icon name="project" />
            Move
          </Button>
        }
        selected={projectId}
        choices={places}
        onChoose={(chosen) => move.mutate(chosen)}
      />
      {move.error && (
        <span role="alert" className="text-danger">
          {move.error.message}
        </span>
      )}
    </>
  )
}
