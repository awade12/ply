// Excalidraw draws, and Ply brings its own tools. Its own menus and windows are hidden in
// board.css, and closed here when one of its shortcuts opens them.
import '../canvas/board-files.ts'
import { Excalidraw, FONT_FAMILY } from '@excalidraw/excalidraw'
import '@excalidraw/excalidraw/index.css'
import type { ExcalidrawProps } from '@excalidraw/excalidraw/types'
import { isImageType, maxImageBytes } from '@tracker/contract'
import { AnimatePresence, motion } from 'motion/react'
import { useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { quick } from '../../../shared/motion/transitions.ts'
import { Button } from '../../../shared/ui/button.tsx'
import { Icon } from '../../../shared/ui/icon.tsx'
import { type OpenDocument, uploadImage } from '../../document/documents-query.ts'
import { DocumentStatus } from '../../document/editor/document-status.tsx'
import type { IssueContext } from '../../issue/data/issue-context.ts'
import type { BoardSlots } from '../board-screen.tsx'
import { readColor } from '../canvas/board-colors.ts'
import { pressKey } from '../canvas/draw.ts'
import { IssueCards } from '../issues/issue-cards.tsx'
import { MadeIssues, MakeIssues } from '../issues/make-issues.tsx'
import { useNoteIssues } from '../issues/use-note-issues.ts'
import { useOpenCard } from '../issues/use-open-card.ts'
import { LockBar } from '../lock/lock-bar.tsx'
import { useBoardLock } from '../lock/use-board-lock.ts'
import { LookWindow } from '../look/look-window.tsx'
import { BoardMenu, type MenuPlace } from '../menu/board-menu.tsx'
import { savePicture } from '../menu/save-picture.ts'
import { ChoiceBar } from '../tools/choice-bar.tsx'
import { ToolBar } from '../tools/tool-bar.tsx'
import { ToolButton } from '../tools/tool-button.tsx'
import { useTools } from '../tools/use-tools.ts'
import { TurnBar } from '../turn/turn-bar.tsx'
import './board.css'
import { BoardTitle } from './board-title.tsx'
import { closed, hasOwnWindow, uiOptions } from './own-windows.ts'
import { readElements, useBoard } from './use-board.ts'

type BoardSpaceProps = { board: OpenDocument; context: IssueContext; slots: BoardSlots }

export default function BoardSpace({ board, context, slots }: BoardSpaceProps) {
  const { userId, workspace } = context
  const holder = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLElement>(null)
  const { api, title, state, turn, problem, setProblem, ...drawing } = useBoard(board, userId)
  const tools = useTools(api, holder)
  const { look, act } = tools
  const noteIssues = useNoteIssues(api, setProblem)
  const cards = useOpenCard(api, context)
  const [menuPlace, setMenuPlace] = useState<MenuPlace>()
  const [isLookOpen, setIsLookOpen] = useState(false)
  const [isNew] = useState(board.version === 1 && board.title === '')
  const lock = useBoardLock(isNew)
  const isLocked = turn.isWatching || lock.isLocked
  const [start] = useState(() => ({
    elements: readElements(board),
    appState: {
      viewBackgroundColor: 'transparent',
      currentItemFontFamily: FONT_FAMILY.Excalifont,
      currentItemStrokeColor: readColor('ink'),
    },
  }))
  function handleChange(
    ...[elements, appState]: Parameters<NonNullable<ExcalidrawProps['onChange']>>
  ) {
    if (appState.errorMessage) setProblem(String(appState.errorMessage))
    if (appState.contextMenu) {
      const { left, top } = appState.contextMenu
      const { x, y } = holder.current?.getBoundingClientRect() ?? { x: 0, y: 0 }
      const spot = new DOMRect(x + left, y + top)
      setMenuPlace({ getBoundingClientRect: () => spot })
    }
    if (hasOwnWindow(appState)) api?.updateScene({ appState: closed })
    tools.follow(elements, appState)
    drawing.change(elements)
  }

  function changeLock(shouldLock: boolean) {
    api?.updateScene({ appState: { selectedElementIds: {}, selectedGroupIds: {} } })
    setIsLookOpen(false)
    tools.chooseTool('selection')
    lock.change(shouldLock)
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
      onPointerDownCapture={({ target }) => {
        if (target instanceof HTMLCanvasElement) setIsLookOpen(false)
      }}
      onKeyDownCapture={(event) => {
        if (event.key === 'Escape' && isLookOpen) {
          event.stopPropagation()
          return setIsLookOpen(false)
        }
        const isTyping =
          event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement
        const hasCommand = event.metaKey || event.ctrlKey || event.altKey
        const isOnCanvas = !(
          event.target instanceof HTMLElement && event.target.closest('button, a')
        )
        const isUndo = event.key === 'z' && (event.metaKey || event.ctrlKey) && !event.shiftKey
        if (isUndo && !isTyping && !lock.isLocked && noteIssues.made) {
          event.stopPropagation()
          return noteIssues.undo()
        }
        if (event.key === 'Enter' && !isTyping && isOnCanvas && cards.openPicked()) {
          return event.stopPropagation()
        }
        if (event.key !== 'n' || isTyping || hasCommand || isLocked) return
        event.stopPropagation()
        tools.chooseTool('note')
      }}
      onDoubleClickCapture={(event) => {
        const isOnCanvas = event.target instanceof HTMLCanvasElement
        if (isOnCanvas && cards.openAt(event)) event.stopPropagation()
      }}
      onKeyDown={(event) => {
        if (!(event.target instanceof Node && event.currentTarget.contains(event.target))) return
        const isForPly = (event.metaKey || event.ctrlKey) && /^[kb]$/i.test(event.key)
        if (!isForPly) event.stopPropagation()
      }}
    >
      {slots.title &&
        createPortal(
          <BoardTitle
            title={title}
            isLocked={isLocked}
            isNew={isNew}
            onChange={drawing.rename}
            onDone={() => tools.chooseTool('selection')}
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
        viewModeEnabled={isLocked}
        zenModeEnabled={false}
        gridModeEnabled={false}
        objectsSnapModeEnabled
        validateEmbeddable={false}
        aiEnabled={false}
        autoFocus={!isNew}
        UIOptions={uiOptions}
        generateIdForFile={keepPicture}
        onChange={handleChange}
        onPointerUp={(tool, { origin }) => {
          if (tool.type === 'custom') setTimeout(() => tools.placeNote(origin))
        }}
      />
      <IssueCards api={api} context={context} />
      {!isLocked && (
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
        aria-label={`Board menu, zoom ${look?.zoom ?? 100}%`}
        title="Board menu"
        onClick={(event) => {
          api?.updateScene({ appState: { selectedElementIds: {}, selectedGroupIds: {} } })
          setMenuPlace(event.currentTarget)
        }}
        className="absolute right-3 bottom-6 z-10 flex h-10 items-center rounded-[11px] px-2.5 font-normal text-ink-soft tabular-nums transition-colors hover:text-ink @max-xl:hidden"
      >
        {look?.zoom ?? 100}%
      </button>
      {look && (
        <BoardMenu
          place={menuPlace}
          nextField={canvas}
          look={look}
          isWatching={isLocked}
          onClose={() => {
            canvas.current = holder.current?.querySelector<HTMLElement>('.excalidraw') ?? null
            setMenuPlace(undefined)
          }}
          onAction={act}
          onShowEverything={() => drawing.showEverything()}
          onSavePicture={() => {
            if (api)
              savePicture(api, title).catch(() =>
                setProblem('The picture wasn’t saved. Try again.'),
              )
          }}
        />
      )}
      <div className="pointer-events-none absolute inset-x-3 bottom-5 z-10 flex flex-col items-center gap-2 *:pointer-events-auto">
        {problem && (
          <p role="alert" className="rounded-xl bg-selected px-4 py-2.5 text-danger">
            {problem}
          </p>
        )}
        <AnimatePresence mode="popLayout" initial={false}>
          {noteIssues.made && !lock.isLocked && (
            <motion.div key="made" {...arriving} className="max-w-[min(100%,36rem)]">
              <MadeIssues
                made={noteIssues.made}
                isBusy={noteIssues.isUndoing}
                onUndo={noteIssues.undo}
              />
            </motion.div>
          )}
          {turn.isWatching || (turn.isMine && turn.turn?.askerId) ? (
            <motion.div key="turn" {...arriving} className="max-w-[min(100%,36rem)]">
              <TurnBar turn={turn} people={workspace.people} userId={userId} />
            </motion.div>
          ) : null}
          {lock.isLocked && !turn.isWatching && (
            <motion.div key="lock" {...arriving} className="max-w-[min(100%,36rem)]">
              <LockBar onUnlock={() => changeLock(false)} />
            </motion.div>
          )}
          {!isLocked && look && (
            <motion.div key="tools" {...arriving} className="flex flex-col items-center gap-2">
              <ChoiceBar
                look={look}
                color={tools.color}
                onTool={tools.chooseTool}
                onColor={tools.chooseColor}
                onDelete={() => pressKey(holder.current, 'Delete')}
                action={
                  look.things.noteCount > 0 ? (
                    <MakeIssues
                      count={look.things.noteCount}
                      workspace={workspace}
                      isBusy={noteIssues.isMaking}
                      onMake={noteIssues.make}
                    />
                  ) : (
                    look.picked === 'issue' &&
                    look.things.count === 1 && (
                      <Button look="bare" onClick={cards.openPicked}>
                        Open issue
                      </Button>
                    )
                  )
                }
              >
                {look.style.parts.length > 0 && (
                  <LookWindow
                    style={look.style}
                    isOpen={isLookOpen}
                    onOpen={setIsLookOpen}
                    onFill={tools.chooseFill}
                    onWidth={tools.chooseWidth}
                    onAction={act}
                  />
                )}
                {look.picked !== 'none' && (
                  <button
                    type="button"
                    aria-label="More"
                    title="More"
                    onClick={(event) => setMenuPlace(event.currentTarget)}
                    className="grid size-8 place-items-center rounded-[9px] text-ink-soft transition-colors hover:bg-ink/8 hover:text-ink @max-xl:size-10"
                  >
                    <Icon name="more" />
                  </button>
                )}
              </ChoiceBar>
              <ToolBar
                tool={look.tool}
                onChoose={tools.chooseTool}
                onUndo={() => pressKey(holder.current, 'z', true)}
                onLock={() => changeLock(true)}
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
