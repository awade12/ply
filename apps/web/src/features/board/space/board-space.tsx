// Excalidraw draws, and Ply brings its own tools. Its own menus and windows are hidden in
// board.css, and closed here when one of its shortcuts opens them.
import '../canvas/board-files.ts'
import { Excalidraw, FONT_FAMILY } from '@excalidraw/excalidraw'
import '@excalidraw/excalidraw/index.css'
import type { AppState, ExcalidrawProps } from '@excalidraw/excalidraw/types'
import { isImageType, maxImageBytes } from '@tracker/contract'
import { AnimatePresence, motion } from 'motion/react'
import { useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { quick } from '../../../shared/motion/transitions.ts'
import { type OpenDocument, uploadImage } from '../../document/documents-query.ts'
import { DocumentStatus } from '../../document/editor/document-status.tsx'
import type { IssueContext } from '../../issue/data/issue-context.ts'
import type { BoardSlots } from '../board-screen.tsx'
import { type BoardColor, readColor } from '../canvas/board-colors.ts'
import { addNote, paintPicked, pressKey } from '../canvas/draw.ts'
import { isSameLook, type Look, readLook } from '../canvas/read-look.ts'
import { ChoiceBar } from '../tools/choice-bar.tsx'
import { ToolBar } from '../tools/tool-bar.tsx'
import { ToolButton } from '../tools/tool-button.tsx'
import type { Tool } from '../tools/tools.ts'
import { TurnBar } from '../turn/turn-bar.tsx'
import './board.css'
import { BoardTitle } from './board-title.tsx'
import { readElements, useBoard } from './use-board.ts'

const uiOptions: ExcalidrawProps['UIOptions'] = {
  canvasActions: {
    changeViewBackgroundColor: false,
    clearCanvas: false,
    export: false,
    loadScene: false,
    saveToActiveFile: false,
    toggleTheme: false,
    saveAsImage: false,
  },
}
const closed = {
  contextMenu: null,
  openDialog: null,
  openMenu: null,
  openPopup: null,
  openSidebar: null,
  errorMessage: null,
  showHyperlinkPopup: false as const,
}
const hasOwnWindow = (state: AppState) =>
  Boolean(
    state.contextMenu ||
      state.openDialog ||
      state.openMenu ||
      state.openPopup ||
      state.openSidebar ||
      state.errorMessage ||
      state.showHyperlinkPopup,
  )

type BoardSpaceProps = { board: OpenDocument; context: IssueContext; slots: BoardSlots }

export default function BoardSpace({ board, context, slots }: BoardSpaceProps) {
  const { userId, workspace } = context
  const holder = useRef<HTMLDivElement>(null)
  const { api, title, state, turn, problem, setProblem, ...drawing } = useBoard(board, userId)
  const [look, setLook] = useState<Look>({ tool: 'selection', picked: 'none', zoom: 100 })
  const [noteColor, setNoteColor] = useState<BoardColor>('note-sun')
  const [penColor, setPenColor] = useState<BoardColor>('ink')
  const [isNew] = useState(board.version === 1 && board.title === '')
  const [start] = useState(() => ({
    elements: readElements(board),
    appState: {
      viewBackgroundColor: 'transparent',
      currentItemFontFamily: FONT_FAMILY.Excalifont,
      currentItemStrokeColor: readColor('ink'),
    },
  }))
  const isForNotes = look.tool === 'note' || look.picked === 'note'

  function handleChange(
    ...[elements, appState]: Parameters<NonNullable<ExcalidrawProps['onChange']>>
  ) {
    if (appState.errorMessage) setProblem(String(appState.errorMessage))
    if (hasOwnWindow(appState)) api?.updateScene({ appState: closed })
    const next = readLook(elements, appState)
    setLook((current) => (isSameLook(current, next) ? current : next))
    const ink = readColor(next.picked === 'note' ? 'selected' : penColor)
    const width = next.tool === 'freedraw' ? 1 : 2
    if (appState.currentItemStrokeColor !== ink || appState.currentItemStrokeWidth !== width) {
      api?.updateScene({
        appState: { currentItemStrokeColor: ink, currentItemStrokeWidth: width },
      })
    }
    drawing.change(elements)
  }

  function chooseTool(tool: Tool) {
    if (tool === 'note') api?.setActiveTool({ type: 'custom', customType: 'note' })
    else if (tool === 'image') api?.setActiveTool({ type: 'image', insertOnCanvasDirectly: true })
    else api?.setActiveTool({ type: tool })
    if (tool !== 'image') holder.current?.querySelector<HTMLElement>('.excalidraw')?.focus()
  }

  function chooseColor(color: BoardColor) {
    if (isForNotes) setNoteColor(color)
    else setPenColor(color)
    if (!api) return
    if (!isForNotes) api.updateScene({ appState: { currentItemStrokeColor: readColor(color) } })
    if (look.picked !== 'none') paintPicked(api, color)
  }

  async function keepPicture(file: File) {
    if (!isImageType(file.type)) throw new Error('Use a PNG, JPEG, GIF, WebP or AVIF image')
    if (file.size > maxImageBytes) throw new Error('Images can be up to 10 MB')
    return (await uploadImage(board.id, file)).id
  }

  return (
    <div
      ref={holder}
      role="application"
      aria-label="Board"
      className="board relative h-full"
      onKeyDownCapture={(event) => {
        const isTyping =
          event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement
        const hasCommand = event.metaKey || event.ctrlKey || event.altKey
        if (event.key !== 'n' || isTyping || hasCommand || turn.isWatching) return
        event.stopPropagation()
        chooseTool('note')
      }}
      onKeyDown={(event) => {
        const isForPly = (event.metaKey || event.ctrlKey) && /^[kb]$/i.test(event.key)
        if (!isForPly) event.stopPropagation()
      }}
    >
      {slots.title &&
        createPortal(
          <BoardTitle
            title={title}
            isLocked={turn.isWatching}
            isNew={isNew}
            onChange={drawing.rename}
            onDone={() => chooseTool('selection')}
          />,
          slots.title,
        )}
      {slots.status &&
        createPortal(<DocumentStatus documentId={board.id} state={state} />, slots.status)}
      <Excalidraw
        excalidrawAPI={drawing.open}
        initialData={start}
        theme="light"
        name={title}
        viewModeEnabled={turn.isWatching}
        zenModeEnabled={false}
        gridModeEnabled={false}
        validateEmbeddable={false}
        aiEnabled={false}
        autoFocus={!isNew}
        UIOptions={uiOptions}
        generateIdForFile={keepPicture}
        onChange={handleChange}
        onPointerUp={(tool, { origin }) => {
          if (!api || tool.type !== 'custom') return
          setTimeout(() => {
            addNote(api, origin, noteColor)
            requestAnimationFrame(() => pressKey(holder.current, 'Enter'))
          })
        }}
      />
      {!turn.isWatching && (
        <div className="absolute bottom-6 left-3 z-10 flex @max-xl:hidden">
          <ToolButton icon="undo" name="Undo" onClick={() => pressKey(holder.current, 'z', true)} />
          <ToolButton
            icon="undo"
            name="Redo"
            className="-scale-x-100"
            onClick={() => pressKey(holder.current, 'Z', true)}
          />
        </div>
      )}
      <button
        type="button"
        title="Show everything"
        onClick={() => drawing.showEverything()}
        className="absolute right-3 bottom-6 z-10 flex h-10 items-center rounded-[11px] px-2.5 font-normal text-ink-soft tabular-nums transition-colors hover:text-ink @max-xl:hidden"
      >
        {look.zoom}%
      </button>
      <div className="pointer-events-none absolute inset-x-3 bottom-5 z-10 flex flex-col items-center gap-2 *:pointer-events-auto">
        {problem && (
          <p role="alert" className="rounded-xl bg-selected px-4 py-2.5 text-danger">
            {problem}
          </p>
        )}
        <AnimatePresence mode="popLayout" initial={false}>
          {turn.isWatching || (turn.isMine && turn.turn?.askerId) ? (
            <motion.div key="turn" {...arriving}>
              <TurnBar turn={turn} people={workspace.people} userId={userId} />
            </motion.div>
          ) : null}
          {!turn.isWatching && (
            <motion.div key="tools" {...arriving} className="flex flex-col items-center gap-2">
              <ChoiceBar
                tool={look.tool}
                picked={look.picked}
                color={isForNotes ? noteColor : penColor}
                onTool={chooseTool}
                onColor={chooseColor}
                onDelete={() => pressKey(holder.current, 'Delete')}
              />
              <ToolBar
                tool={look.tool}
                onChoose={chooseTool}
                onUndo={() => pressKey(holder.current, 'z', true)}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

const arriving = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: 16 },
  transition: quick,
}
