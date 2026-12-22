// The address changes a moment before the page does, so an address inside Notes is never kept as the way back.
// Each page draws its own sidebar, so a new page starts with the one that was showing and then slides to its own.
import { useLocation, useMatch } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { keepWayBack } from '../../../notes/data/way-back.ts'

export type Space = 'main' | 'notes'

let lastSpace: Space | undefined

export function useSpace(workspace: string) {
  const isInNotes = useMatch({ from: '/_signed-in/$workspace/notes/', shouldThrow: false })
  const { href, pathname } = useLocation()
  const space: Space = isInNotes ? 'notes' : 'main'
  const [shown, setShown] = useState(() => lastSpace ?? space)

  useEffect(() => {
    lastSpace = space
    setShown(space)
  }, [space])

  useEffect(() => {
    const isAddressInNotes = pathname === `/${workspace}/notes`
    if (space === 'main' && !isAddressInNotes) keepWayBack(workspace, href)
  }, [space, workspace, href, pathname])

  return shown
}
