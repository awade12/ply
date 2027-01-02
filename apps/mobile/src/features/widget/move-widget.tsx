// The Lock Screen draws this on its own, apart from the app, so everything it needs is inside the function or in its props.
import { AccessoryWidgetBackground, Image, Text, VStack, ZStack } from '@expo/ui/swift-ui'
import {
  containerBackground,
  font,
  foregroundStyle,
  frame,
  lineLimit,
  minimumScaleFactor,
  monospacedDigit,
  widgetURL,
} from '@expo/ui/swift-ui/modifiers'
import { createWidget, type WidgetEnvironment } from 'expo-widgets'

type MoveWidgetProps = { count?: number; words: string }

const MoveWidget = ({ count, words }: MoveWidgetProps, { widgetFamily }: WidgetEnvironment) => {
  'widget'
  const page = [containerBackground('clear', 'widget'), widgetURL('ply://')]
  if (widgetFamily === 'accessoryInline') return <Text modifiers={page}>{words}</Text>
  if (widgetFamily === 'accessoryRectangular') {
    return (
      <VStack
        alignment="leading"
        spacing={1}
        modifiers={[...page, frame({ maxWidth: 1000, alignment: 'leading' })]}
      >
        <Text modifiers={[font({ size: 13, weight: 'medium' }), foregroundStyle('secondary')]}>
          Ply
        </Text>
        <Text
          modifiers={[
            font({ size: 17, weight: 'semibold' }),
            lineLimit(2),
            minimumScaleFactor(0.8),
          ]}
        >
          {words}
        </Text>
      </VStack>
    )
  }
  return (
    <ZStack modifiers={page}>
      <AccessoryWidgetBackground />
      {count ? (
        <Text
          modifiers={[
            font({ size: 30, weight: 'semibold', design: 'rounded' }),
            monospacedDigit(),
            minimumScaleFactor(0.5),
          ]}
        >
          {String(count)}
        </Text>
      ) : (
        <Image systemName={count === 0 ? 'checkmark' : 'circle.lefthalf.filled'} size={24} />
      )}
    </ZStack>
  )
}

export const moveWidget = createWidget<MoveWidgetProps>('MoveWidget', MoveWidget, {
  words: 'Open Ply to start',
})
