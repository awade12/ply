import { Image } from 'expo-image'
import { styled } from 'nativewind'
import { View } from 'react-native'
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated'
import { Press } from '../../../../shared/button/press.tsx'
import { Icon } from '../../../../shared/mark/icon.tsx'
import { Words } from '../../../../shared/text/words.tsx'
import type { Files } from './use-files.ts'

const Thumbnail = styled(Image, { className: 'style' })

export function FileList({ files: { files, problem, isAdding, remove } }: { files: Files }) {
  return (
    <>
      {files.map(({ id, name, preview }) => (
        <Animated.View
          key={id}
          entering={FadeIn.duration(180)}
          exiting={FadeOut.duration(120)}
          layout={LinearTransition.duration(200)}
          className="h-11 flex-row items-center gap-3 pl-4.5"
        >
          <View className="size-8 items-center justify-center">
            {preview ? (
              <Thumbnail source={preview} contentFit="cover" className="size-8 rounded-lg" />
            ) : (
              <Icon name="document" className="size-5.5 text-ink-muted" />
            )}
          </View>
          <Words numberOfLines={1} className="flex-1 text-[15px] leading-5 text-ink">
            {name}
          </Words>
          <Press
            label={`Remove ${name}`}
            onPress={() => remove(id)}
            className="size-11 items-center justify-center"
          >
            <Icon name="close" className="size-4.5 text-ink-muted" />
          </Press>
        </Animated.View>
      ))}
      {isAdding && (
        <Words className="px-4.5 pb-2 text-[15px] leading-5 text-ink-muted">Adding…</Words>
      )}
      {problem && (
        <Words accessibilityRole="alert" className="px-4.5 pb-2 text-[15px] leading-5 text-danger">
          {problem}
        </Words>
      )}
    </>
  )
}
