import { readAddress } from '@tracker/client'
import { useState } from 'react'
import { View } from 'react-native'
import { Button } from '../../../button/button.tsx'
import { Sheet } from '../../../sheet/sheet.tsx'
import { Field } from '../../../text/field.tsx'
import { Words } from '../../../text/words.tsx'

type LinkSheetProps = {
  isOpen: boolean
  address?: string
  onSave: (address?: string) => void
  onClose: () => void
}

export function LinkSheet({ isOpen, address, onSave, onClose }: LinkSheetProps) {
  return (
    <Sheet title="Link" isOpen={isOpen} onClose={onClose}>
      <LinkForm address={address} onSave={onSave} />
    </Sheet>
  )
}

function LinkForm({ address = '', onSave }: Pick<LinkSheetProps, 'address' | 'onSave'>) {
  const [text, setText] = useState(address)
  const [isWrong, setIsWrong] = useState(false)

  function save() {
    const saved = readAddress(text)
    if (saved) onSave(saved)
    else setIsWrong(true)
  }

  return (
    <View className="px-6">
      <Field
        label="Web address"
        hint="example.com"
        autoFocus
        autoCapitalize="none"
        autoCorrect={false}
        inputMode="url"
        enterKeyHint="done"
        submitBehavior="submit"
        value={text}
        onChangeText={(next) => {
          setText(next)
          setIsWrong(false)
        }}
        onSubmitEditing={save}
        className="h-14 font-sans text-[18px] leading-[24px] tracking-[0px] text-ink"
      />
      {isWrong && (
        <Words accessibilityRole="alert" className="pb-1 text-[15px] leading-5 text-danger">
          Type a web address, like example.com
        </Words>
      )}
      <View className="flex-row gap-2.5 pt-2">
        {address !== '' && (
          <Button look="raised" className="flex-1" onPress={() => onSave(undefined)}>
            Remove link
          </Button>
        )}
        <Button look="main" className="flex-1" isDisabled={!text.trim()} onPress={save}>
          Save link
        </Button>
      </View>
    </View>
  )
}
