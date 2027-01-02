import { ToolButton } from './tool-button.tsx'
import { listVariants, type Tool, toolChoices } from './tools.ts'

type ToolBarProps = {
  tool: string
  onChoose: (tool: Tool) => void
  onUndo: () => void
  onLock: () => void
}

export function ToolBar({ tool, onChoose, onUndo, onLock }: ToolBarProps) {
  return (
    <div
      role="toolbar"
      aria-label="Drawing tools"
      className="flex items-center gap-1 rounded-2xl bg-selected p-1.5 shadow-2xl shadow-black/40"
    >
      {toolChoices.map((choice) => (
        <ToolButton
          key={choice.tool}
          icon={choice.icon}
          name={choice.name}
          shortcut={choice.key}
          aria-pressed={
            tool === choice.tool || listVariants(tool).some((one) => one.tool === choice.tool)
          }
          onClick={() => onChoose(choice.tool)}
          className={choice.isOnPhone ? '' : '@max-xl:hidden'}
        />
      ))}
      <ToolButton icon="undo" name="Undo" onClick={onUndo} className="@xl:hidden" />
      <ToolButton icon="lock" name="Lock the board" onClick={onLock} />
    </div>
  )
}
