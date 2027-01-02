// The share button opens the app with an address that isn't a page. What was shared opens by itself, above the page someone is on.
type Opened = { path: string; initial: boolean }

export const redirectSystemPath = ({ path, initial }: Opened) => {
  if (!path.startsWith('ply://expo-sharing')) return path
  return initial ? '/' : null
}
