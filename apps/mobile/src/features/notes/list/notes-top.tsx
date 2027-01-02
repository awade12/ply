import { useState } from 'react'
import { View } from 'react-native'
import { Press } from '../../../shared/button/press.tsx'
import { Icon } from '../../../shared/mark/icon.tsx'
import { Field } from '../../../shared/text/field.tsx'
import { Title } from '../../../shared/text/words.tsx'

type NotesTopProps = {
  search: string
  isCreating: boolean
  onSearch: (search: string) => void
  onCreate: () => void
}

export function NotesTop({ search, isCreating, onSearch, onCreate }: NotesTopProps) {
  const [isSearching, setIsSearching] = useState(false)

  function stopSearching() {
    onSearch('')
    setIsSearching(false)
  }

  if (isSearching) {
    return (
      <View className="h-14 flex-row items-center gap-3 px-6">
        <Icon name="search" className="size-6 text-ink-soft" />
        <Field
          label="Search notes"
          autoFocus
          value={search}
          onChangeText={onSearch}
          autoCorrect={false}
          enterKeyHint="search"
          inputMode="search"
          className="h-12 flex-1 font-sans text-[20px] leading-6 tracking-[0px] text-ink"
        />
        <Press
          label="Stop searching"
          hitSlop={8}
          onPress={stopSearching}
          className="size-11 items-end justify-center"
        >
          <Icon name="close" className="size-6.5 text-ink" />
        </Press>
      </View>
    )
  }
  return (
    <View className="h-14 flex-row items-center gap-1 px-6">
      <Title className="flex-1 text-[34px] leading-10 tracking-[-0.85px]">Notes</Title>
      <Press
        label="New note"
        disabled={isCreating}
        onPress={onCreate}
        className="size-11 items-center justify-center"
      >
        <Icon name="edit" className="size-6.5 text-ink" />
      </Press>
      <Press
        label="Search"
        hitSlop={8}
        onPress={() => setIsSearching(true)}
        className="size-11 items-end justify-center"
      >
        <Icon name="search" className="size-6.5 text-ink" />
      </Press>
    </View>
  )
}
