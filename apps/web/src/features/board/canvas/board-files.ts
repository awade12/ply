// Tells Excalidraw to load its fonts from this server. It has to run before Excalidraw does.
Reflect.set(window, 'EXCALIDRAW_ASSET_PATH', import.meta.env.BOARD_FILES)
