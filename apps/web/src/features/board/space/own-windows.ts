// Excalidraw opens its own menus and windows for some shortcuts. Ply shows its own instead.
import type { AppState, ExcalidrawProps } from '@excalidraw/excalidraw/types'

export const uiOptions: ExcalidrawProps['UIOptions'] = {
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

export const closed = {
  contextMenu: null,
  openDialog: null,
  openMenu: null,
  openPopup: null,
  openSidebar: null,
  errorMessage: null,
  showHyperlinkPopup: false as const,
}

export const hasOwnWindow = (state: AppState) =>
  Boolean(
    state.contextMenu ||
      state.openDialog ||
      state.openMenu ||
      state.openPopup ||
      state.openSidebar ||
      state.errorMessage ||
      state.showHyperlinkPopup,
  )
