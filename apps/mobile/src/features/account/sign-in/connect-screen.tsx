import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { View } from 'react-native'
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Button } from '../../../shared/button/button.tsx'
import { PlyMark } from '../../../shared/mark/ply-mark.tsx'
import { Field } from '../../../shared/text/field.tsx'
import { Title, Words } from '../../../shared/text/words.tsx'
import { useSession } from '../session.tsx'
import { checkServer, readAddress } from './server-address.ts'
import { signIn } from './sign-in.ts'

export function ConnectScreen() {
  const { top } = useSafeAreaInsets()
  const { startSession } = useSession()
  const [typed, setTyped] = useState('')
  const address = readAddress(typed)
  const connect = useMutation({
    mutationFn: async (server: string) => {
      await checkServer(server)
      return signIn(server)
    },
    onSuccess: (session) => session && startSession(session),
  })

  function submit(server = address) {
    if (server && !connect.isPending) connect.mutate(server)
  }

  return (
    <View className="flex-1 bg-canvas">
      <KeyboardAwareScrollView
        bottomOffset={92}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        alwaysBounceVertical={false}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: top + 72 }}
        contentContainerClassName="px-6 pb-8"
      >
        <PlyMark className="h-21.5 w-18" />
        <Title className="pt-9 text-[44px] leading-[50px] tracking-[-1.3px]">
          Where's your Ply?
        </Title>
        <Words className="pt-3 text-[17px] leading-[26px] text-ink-soft">
          It runs on your own server. Type the address you open in the browser.
        </Words>
        <Field
          label="Address of your Ply"
          hint="ply.example.com"
          autoFocus
          value={typed}
          onChangeText={(text) => {
            setTyped(text)
            if (connect.isError) connect.reset()
          }}
          onSubmitEditing={({ nativeEvent }) => submit(readAddress(nativeEvent.text))}
          submitBehavior="submit"
          inputMode="url"
          textContentType="URL"
          autoCapitalize="none"
          autoCorrect={false}
          spellCheck={false}
          enterKeyHint="go"
          enablesReturnKeyAutomatically
          className="mt-9 h-14 rounded-2xl bg-selected px-4.5 font-sans text-[18px] leading-[22px] tracking-[0px] text-ink"
        />
        <Button
          look="main"
          className="mt-3 min-h-13.5"
          isDisabled={!address || connect.isPending}
          onPress={() => submit()}
        >
          {connect.isPending ? 'Connecting' : 'Continue'}
        </Button>
        {connect.error && (
          <Words
            accessibilityLiveRegion="polite"
            className="pt-4 text-[15px] leading-5 text-danger"
          >
            {connect.error.message}
          </Words>
        )}
      </KeyboardAwareScrollView>
    </View>
  )
}
