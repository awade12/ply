import type { ReactNode } from 'react'
import { Icon } from '../../../shared/ui/icon.tsx'
import { type BoardColor, noteColors, penColors } from '../canvas/board-colors.ts'
import type { Look } from '../canvas/read-look.ts'
import { ToolButton } from './tool-button.tsx'
import { listVariants, type Tool } from './tools.ts'

type ChoiceBarProps = {
  look: Look
  color: BoardColor
  onTool: (tool: Tool) => void
  onColor: (color: BoardColor) => void
  onDelete: () => void
  children: ReactNode
  action: ReactNode
}

export function ChoiceBar(props: ChoiceBarProps) {
  const { look, color, onTool, onColor, onDelete, children, action } = props
  const { tool, picked, style } = look
  const variants = listVariants(tool)
  const isForNotes = tool === 'note' || picked === 'note'
  const hasColors = isForNotes || style.parts.length > 0
  if (!hasColors && variants.length === 0 && picked === 'none') return null
  return (
    <div className="flex flex-wrap items-center justify-center gap-1 rounded-2xl bg-selected p-1.5 shadow-2xl shadow-black/40">
      {variants.map((shape) => (
        <ToolButton
          key={shape.tool}
          icon={shape.tool}
          name={shape.name}
          aria-pressed={tool === shape.tool}
          onClick={() => onTool(shape.tool)}
          className="size-8! @max-xl:size-10!"
        />
      ))}
      {hasColors &&
        (isForNotes ? noteColors : penColors).map((each) => (
          <button
            key={each.color}
            type="button"
            aria-label={each.name}
            title={each.name}
            aria-pressed={each.color === color}
            onClick={() => onColor(each.color)}
            className="group/color grid size-8 place-items-center rounded-[9px] transition-colors hover:bg-ink/8 aria-pressed:bg-ink/14 @max-xl:size-10"
          >
            <span className={`size-4 rounded-full ${each.fill}`} />
          </button>
        ))}
      {(style.parts.length > 0 || picked !== 'none') && children}
      {picked !== 'none' && (
        <button
          type="button"
          aria-label="Delete what’s selected"
          title="Delete"
          onClick={onDelete}
          className="grid size-8 place-items-center rounded-[9px] text-ink-soft transition-colors hover:bg-ink/8 hover:text-ink @max-xl:size-10"
        >
          <Icon name="trash" />
        </button>
      )}
      {action}
    </div>
  )
}
