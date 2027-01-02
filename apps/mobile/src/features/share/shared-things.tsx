import { useEffect } from 'react'
import { Alert, AppState } from 'react-native'
import { askForIssue } from '../create/ask-for-issue.ts'
import { takeShared } from './take-shared.ts'

const openShared = () =>
  takeShared().then(
    (shared) => shared && askForIssue(shared),
    () => Alert.alert("That wasn't shared", "Ply couldn't open it. Try sharing it again."),
  )

export function SharedThings() {
  useEffect(() => {
    void openShared()
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') void openShared()
    })
    return () => appState.remove()
  }, [])
  return null
}
