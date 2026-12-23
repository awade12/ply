// Excalidraw's own commands, like grouping and lining up, aren't part of what it offers to other apps.
// A command we add is handed the app when a key is pressed, and that's how the others are found.
import type { ActionManager } from '@excalidraw/excalidraw/actions/manager'
import type { ActionName } from '@excalidraw/excalidraw/actions/types'
import type { ExcalidrawImperativeAPI } from '@excalidraw/excalidraw/types'
import { pressKey } from './draw.ts'

const unusedKey = 'F20'
const managers = new WeakMap<ExcalidrawImperativeAPI, ActionManager>()

function findManager(api: ExcalidrawImperativeAPI, holder: HTMLElement | null) {
  if (!managers.has(api)) {
    api.registerAction({
      name: 'commandPalette',
      label: '',
      trackEvent: false,
      perform: () => false,
      keyTest: (_event, _state, _elements, app) => {
        managers.set(api, Reflect.get(app, 'actionManager'))
        return false
      },
    })
    pressKey(holder, unusedKey)
  }
  return managers.get(api)
}

export function runAction(
  api: ExcalidrawImperativeAPI,
  holder: HTMLElement | null,
  name: ActionName,
  value?: unknown,
) {
  const manager = findManager(api, holder)
  const action = manager?.actions[name]
  if (action) manager.executeAction(action, 'api', value)
}
