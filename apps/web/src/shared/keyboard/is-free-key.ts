const busyPlaces = 'input, textarea, [contenteditable], [role=dialog], [role=menu]'

export function isFreeKey(event: Event): event is KeyboardEvent {
  if (!(event instanceof KeyboardEvent) || event.defaultPrevented || event.repeat) return false
  if (event.metaKey || event.ctrlKey || event.altKey) return false
  return !(event.target instanceof Element && event.target.closest(busyPlaces))
}
