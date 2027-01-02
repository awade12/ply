import * as SecureStore from 'expo-secure-store'
import { useState } from 'react'
import { useWork } from './work.tsx'

const storageKey = 'team'

export function useLastTeam() {
  const { workspace } = useWork()
  const [chosenId, setChosenId] = useState(() => SecureStore.getItem(storageKey))
  const team = workspace.teams.find(({ id }) => id === chosenId) ?? workspace.teams[0]

  function chooseTeam(id: string) {
    SecureStore.setItem(storageKey, id)
    setChosenId(id)
  }

  return { team, chooseTeam }
}
