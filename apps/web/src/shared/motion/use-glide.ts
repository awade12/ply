// One highlight follows the pointer between rows marked with data-glide. The short wait before it
// fades keeps it lit across the small gaps between rows.
import { animate, useMotionValue, useReducedMotion } from 'motion/react'
import { type PointerEvent, useRef } from 'react'
import { glide } from './transitions.ts'

const fadeIn = { duration: 0.12 }
const fadeOut = { duration: 0.2, delay: 0.08 }

export function useGlide() {
  const isStill = useReducedMotion()
  const top = useMotionValue(0)
  const height = useMotionValue(0)
  const opacity = useMotionValue(0)
  const row = useRef<Element>(null)

  function hide() {
    if (!row.current) return
    row.current = null
    animate(opacity, 0, isStill ? { duration: 0 } : fadeOut)
  }

  function follow({ target, currentTarget, pointerType, buttons }: PointerEvent<HTMLElement>) {
    if (pointerType !== 'mouse' || !(target instanceof Element)) return
    const next = buttons === 0 ? target.closest('[data-glide]') : null
    if (!next) return hide()
    if (next === row.current) return
    row.current = next
    const place = next.getBoundingClientRect()
    const y = place.top - currentTarget.getBoundingClientRect().top
    if (isStill || opacity.get() < 0.05) {
      top.jump(y)
      height.jump(place.height)
    } else {
      animate(top, y, glide)
      animate(height, place.height, glide)
    }
    animate(opacity, 1, isStill ? { duration: 0 } : fadeIn)
  }

  return {
    style: { y: top, height, opacity },
    handlers: {
      onPointerOver: follow,
      onPointerLeave: hide,
      onPointerDown: hide,
      onScrollCapture: hide,
    },
  }
}
