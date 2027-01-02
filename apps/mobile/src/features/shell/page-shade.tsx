// Dims a page while another one lies on top, and brightens it again as that one is swiped away.
// Pages share one dark background, so without this their words seem to run into each other.
// The progress says nothing until a page first moves, so the shade waits until the page has been covered once.
import { useIsFocused } from 'expo-router'
import { useState } from 'react'
import { Animated } from 'react-native'
import { useTransitionProgress } from 'react-native-screens'

const { add, multiply, subtract } = Animated
const strongest = 0.7
const fill = { position: 'absolute', inset: 0, backgroundColor: 'black' } as const

export function PageShade() {
  const isOnTop = useIsFocused()
  const [hasBeenCovered, setHasBeenCovered] = useState(false)
  if (!isOnTop && !hasBeenCovered) setHasBeenCovered(true)
  return hasBeenCovered ? <Shade /> : null
}

function Shade() {
  const { progress, closing, goingForward } = useTransitionProgress()
  const isCovered = multiply(multiply(goingForward, closing), progress)
  const isUncovered = multiply(
    multiply(subtract(1, goingForward), subtract(1, closing)),
    subtract(1, progress),
  )
  const opacity = multiply(add(isCovered, isUncovered), strongest)
  return <Animated.View pointerEvents="none" style={[fill, { opacity }]} />
}
