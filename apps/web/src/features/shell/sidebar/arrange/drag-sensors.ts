// A press only becomes a drag once it moves, so links still open.
// On touch screens it has to be held first, because moving a finger scrolls.
import { PointerActivationConstraints } from '@dnd-kit/dom'
import { PointerSensor } from '@dnd-kit/react'

export const dragSensors = [
  PointerSensor.configure({
    preventActivation: () => false,
    activationConstraints: ({ pointerType }) =>
      pointerType === 'touch'
        ? [new PointerActivationConstraints.Delay({ value: 250, tolerance: 6 })]
        : [new PointerActivationConstraints.Distance({ value: 5 })],
  }),
]
