import type { ReactNode, RefObject } from 'react'
import { MarkdownEditor } from '../../../../shared/writing/markdown/markdown-editor.tsx'
import { useProjectChoices } from '../../../project/project-tag.tsx'
import type { IssueContext } from '../../data/issue-context.ts'
import { uploadIssueImage } from '../../data/issue-queries.ts'
import { LabelMark, LabelNames } from '../../label/label-mark.tsx'
import { LabelMenu } from '../../label/label-menu.tsx'
import { priorityChoices } from '../../marks/choices.tsx'
import { ChipButton } from '../chip-button.tsx'
import { ChipMenu } from '../chip-menu.tsx'
import { DraftParts } from './draft-parts.tsx'
import type { IssueDraft } from './issue-draft.ts'

type DraftFieldsProps = {
  draft: IssueDraft
  startKey?: string
  hasParts: boolean
  titleHint: string
  isTitleRequired?: boolean
  titleField?: RefObject<HTMLTextAreaElement | null>
  teamId: string
  context: IssueContext
  firstChips?: ReactNode
  lastChips?: ReactNode
  onChange: (change: Partial<IssueDraft>) => void
}

export function DraftFields(props: DraftFieldsProps) {
  const { draft, startKey, hasParts, titleHint, isTitleRequired, titleField } = props
  const { teamId, context, firstChips, lastChips, onChange } = props
  const { workspace } = context
  const projectChoices = useProjectChoices(workspace)
  return (
    <>
      <textarea
        ref={titleField}
        rows={1}
        aria-label="Title"
        placeholder={titleHint}
        value={draft.title}
        onChange={(event) => onChange({ title: event.target.value.replace(/\n/g, ' ') })}
        onKeyDown={(event) => {
          if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
          if (event.metaKey || event.ctrlKey) return
          event.preventDefault()
          event.currentTarget.form?.requestSubmit()
        }}
        maxLength={200}
        required={isTitleRequired}
        className="block max-h-[30vh] w-full field-sizing-content resize-none bg-transparent text-xl font-semibold tracking-tight outline-none placeholder:text-ink-muted"
      />
      <div className="scroll-fade mt-3 max-h-[40vh] overflow-y-auto [&_img]:max-h-48">
        <MarkdownEditor
          key={startKey}
          label="Description"
          placeholder="Add details, or type / for lists, images and more"
          startText={draft.description}
          uploadImage={(file) => uploadIssueImage(teamId, file)}
          onChange={(description) => onChange({ description })}
          className="min-h-24"
        />
      </div>
      {hasParts && (
        <DraftParts
          teamId={teamId}
          parts={draft.subIssues}
          context={context}
          onChange={(subIssues) => onChange({ subIssues })}
        />
      )}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {firstChips}
        <ChipMenu
          name="Priority"
          value={draft.priority}
          choices={priorityChoices}
          onChange={(priority) => onChange({ priority })}
        />
        <LabelMenu
          workspace={workspace}
          value={draft.labelIds}
          onChange={(labelIds) => onChange({ labelIds })}
          trigger={
            <ChipButton aria-label="Labels">
              {draft.labelIds.length > 0 ? (
                <LabelNames workspace={workspace} labelIds={draft.labelIds} limit={3} />
              ) : (
                <>
                  <LabelMark />
                  Labels
                </>
              )}
            </ChipButton>
          }
        />
        {projectChoices.length > 1 && (
          <ChipMenu
            name="Project"
            value={draft.projectId}
            choices={projectChoices}
            onChange={(projectId) => onChange({ projectId })}
          />
        )}
        {lastChips}
      </div>
    </>
  )
}
