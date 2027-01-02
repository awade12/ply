// Text grows with the size chosen in iPhone settings, up to a point where the layout still holds.
import { Text, type TextProps } from 'react-native'

type WordsProps = TextProps & { className: string }

export function Words({ className, ...props }: WordsProps) {
  return <Text maxFontSizeMultiplier={1.5} className={`font-sans ${className}`} {...props} />
}

export function Title({ className, ...props }: WordsProps) {
  return (
    <Text
      accessibilityRole="header"
      maxFontSizeMultiplier={1.3}
      className={`font-title font-semibold text-ink ${className}`}
      {...props}
    />
  )
}
