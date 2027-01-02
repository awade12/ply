import { View } from 'react-native'
import { Button } from '../button/button.tsx'
import { PlyMark } from '../mark/ply-mark.tsx'
import { Title, Words } from '../text/words.tsx'

type EmptyPageProps = {
  title?: string
  text?: string
  action?: string
  onAction?: () => void
  other?: string
  onOther?: () => void
}

export function EmptyPage({ title, text, action, onAction, other, onOther }: EmptyPageProps) {
  if (!title) return <View className="flex-1 bg-canvas" />
  return (
    <View className="flex-1 justify-center bg-canvas px-6">
      <PlyMark className="h-15 w-12.5" left="fill-quiet" right="fill-quiet" />
      <Title className="pt-7 text-[34px] leading-10 tracking-[-0.8px]">{title}</Title>
      <Words className="pt-2 text-[17px] leading-[26px] text-ink-soft">{text}</Words>
      <View className="flex-row gap-2.5 pt-7">
        {action && onAction && (
          <Button look="main" className="flex-1" onPress={onAction}>
            {action}
          </Button>
        )}
        {other && onOther && (
          <Button look="quiet" className="flex-1" onPress={onOther}>
            {other}
          </Button>
        )}
      </View>
    </View>
  )
}
