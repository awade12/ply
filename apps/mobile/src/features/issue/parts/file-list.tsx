import type { IssueDetail } from '@tracker/client'
import { isImageType } from '@tracker/contract'
import { ScrollView, View } from 'react-native'
import { Icon } from '../../../shared/mark/icon.tsx'
import { Picture } from '../../../shared/picture/picture.tsx'
import { Words } from '../../../shared/text/words.tsx'

export function FileList({ files }: { files: IssueDetail['files'] }) {
  if (files.length === 0) return null
  const pictures = files.filter(({ type }) => isImageType(type))
  const others = files.filter(({ type }) => !isImageType(type))
  return (
    <View className="gap-3 pt-8">
      <Words
        accessibilityRole="header"
        className="px-6 text-sm leading-5 font-medium text-ink-muted"
      >
        Files
      </Words>
      {pictures.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerClassName="gap-2.5 px-6"
        >
          {pictures.map(({ id, name }) => (
            <Picture
              key={id}
              path={`/api/files/${id}`}
              label={name}
              className="h-40 w-52 rounded-2xl bg-raised"
            />
          ))}
        </ScrollView>
      )}
      {others.map(({ id, name }) => (
        <View key={id} className="flex-row items-center gap-3 px-6">
          <Icon name="document" className="size-5 text-ink-soft" />
          <Words numberOfLines={1} className="flex-1 text-base leading-5.5 text-ink-soft">
            {name}
          </Words>
        </View>
      ))}
    </View>
  )
}
