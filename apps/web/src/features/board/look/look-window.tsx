import { Popover } from '@base-ui/react/popover'
import { FONT_FAMILY } from '@excalidraw/excalidraw'
import type { ActionName } from '@excalidraw/excalidraw/actions/types'
import { Icon } from '../../../shared/ui/icon.tsx'
import type { Fill, Style } from './read-style.ts'

type LookWindowProps = {
  style: Style
  isOpen: boolean
  onOpen: (isOpen: boolean) => void
  onFill: (fill: Fill) => void
  onWidth: (width: number) => void
  onAction: (name: ActionName, value: unknown) => void
}

type RowProps<Value> = {
  name: string
  selected: Value
  choices: { value: Value; label: string }[]
  onChoose: (value: Value) => void
}

function Row<Value extends string | number>({
  name,
  selected,
  choices,
  onChoose,
}: RowProps<Value>) {
  return (
    <fieldset className="flex h-9 items-center gap-1 pl-2">
      <legend className="sr-only">{name}</legend>
      <span aria-hidden="true" className="w-18 font-normal text-ink-muted">
        {name}
      </span>
      {choices.map(({ value, label }) => (
        <button
          key={value}
          type="button"
          aria-pressed={value === selected}
          onClick={() => onChoose(value)}
          className="h-7 rounded-[7px] px-2 font-normal text-ink-soft transition-colors hover:text-ink aria-pressed:bg-chip aria-pressed:text-ink"
        >
          {label}
        </button>
      ))}
    </fieldset>
  )
}

const fills: RowProps<Fill>['choices'] = [
  { value: 'none', label: 'None' },
  { value: 'solid', label: 'Solid' },
  { value: 'sketch', label: 'Sketched' },
]
const lines: RowProps<Style['line']>['choices'] = [
  { value: 'solid', label: 'Solid' },
  { value: 'dashed', label: 'Dashed' },
  { value: 'dotted', label: 'Dotted' },
]
const widths = [
  { value: 1, label: 'Thin' },
  { value: 2, label: 'Medium' },
  { value: 4, label: 'Thick' },
]
const arrows: RowProps<Style['arrow']>['choices'] = [
  { value: 'sharp', label: 'Straight' },
  { value: 'round', label: 'Curved' },
  { value: 'elbow', label: 'Corners' },
]
const sizes = [
  { value: 16, label: 'Small' },
  { value: 20, label: 'Medium' },
  { value: 28, label: 'Large' },
  { value: 36, label: 'Huge' },
]
const fonts = [
  { value: FONT_FAMILY.Excalifont, label: 'By hand' },
  { value: FONT_FAMILY.Nunito, label: 'Plain' },
  { value: FONT_FAMILY['Comic Shanns'], label: 'Code' },
]

export function LookWindow(props: LookWindowProps) {
  const { style, isOpen, onOpen, onFill, onWidth, onAction } = props
  const { parts } = style
  return (
    <Popover.Root open={isOpen} onOpenChange={(open) => onOpen(open)}>
      <Popover.Trigger
        aria-label="Look"
        title="Look"
        className="grid size-8 place-items-center rounded-[9px] text-ink-soft transition-colors hover:bg-ink/8 hover:text-ink data-popup-open:bg-ink/14 data-popup-open:text-ink @max-xl:size-10"
      >
        <Icon name="settings" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner side="top" sideOffset={12} collisionPadding={12} className="z-30">
          <Popover.Popup
            aria-label="Look"
            className="max-w-[calc(100vw-24px)] origin-[var(--transform-origin)] rounded-xl bg-popup p-1.5 shadow-2xl shadow-black/60 outline-none transition-[scale,opacity] duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0"
          >
            {parts.includes('fill') && (
              <Row name="Fill" selected={style.fill} choices={fills} onChoose={onFill} />
            )}
            {parts.includes('line') && (
              <>
                <Row
                  name="Line"
                  selected={style.line}
                  choices={lines}
                  onChoose={(line) => onAction('changeStrokeStyle', line)}
                />
                <Row name="Thickness" selected={style.width} choices={widths} onChoose={onWidth} />
              </>
            )}
            {parts.includes('arrow') && (
              <Row
                name="Arrow"
                selected={style.arrow}
                choices={arrows}
                onChoose={(arrow) => onAction('changeArrowType', arrow)}
              />
            )}
            {parts.includes('words') && (
              <>
                <Row
                  name="Size"
                  selected={style.size}
                  choices={sizes}
                  onChoose={(size) => onAction('changeFontSize', size)}
                />
                <Row
                  name="Font"
                  selected={style.font}
                  choices={fonts}
                  onChoose={(font) => onAction('changeFontFamily', { currentItemFontFamily: font })}
                />
              </>
            )}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}
