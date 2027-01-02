import type { ComponentProps } from 'react'
import { Pressable } from 'react-native'

type PressProps = Omit<ComponentProps<typeof Pressable>, 'className'> & {
  label?: string
  className?: string
}

export function Press({ label, className = '', ...props }: PressProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      className={`active:opacity-60 ${className}`}
      {...props}
    />
  )
}
