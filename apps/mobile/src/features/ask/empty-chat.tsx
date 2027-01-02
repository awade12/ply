import { Linking, View } from 'react-native'
import { Button } from '../../shared/button/button.tsx'
import { Press } from '../../shared/button/press.tsx'
import { useWork } from '../../shared/data/work.tsx'
import { Title, Words } from '../../shared/text/words.tsx'
import { useChat } from './chat/chat-provider.tsx'

const ideas = ['What should I do next?', 'What did we finish this week?', 'What is stuck?']

export function ConnectFirst() {
  const { session, workspace } = useWork()
  const settings = `${session.address}/${workspace.slug}/settings/ply-agent`
  return (
    <View>
      <Title className="text-[28px] leading-[34px] tracking-[-0.56px]">Connect your own AI</Title>
      <Words className="pt-2 text-[17px] leading-[26px] text-ink-soft">
        You pay your provider directly, and Ply never shows your key to anyone. You do this once, in
        the browser.
      </Words>
      <Button look="main" className="mt-6" onPress={() => void Linking.openURL(settings)}>
        Open the settings
      </Button>
    </View>
  )
}

export function EmptyChat() {
  const { setDraft } = useChat()
  return (
    <View>
      <Title className="text-[28px] leading-[34px] tracking-[-0.56px]">What do you need?</Title>
      <Words className="pt-2 pb-4 text-[17px] leading-[26px] text-ink-soft">
        Ask about your work, or have Ply write issues and notes for you.
      </Words>
      {ideas.map((idea) => (
        <Press
          key={idea}
          label={idea}
          accessibilityHint="Puts this in your question"
          onPress={() => setDraft(idea)}
          className="min-h-11 justify-center"
        >
          <Words className="text-[17px] leading-6 font-medium text-ink">{idea}</Words>
        </Press>
      ))}
    </View>
  )
}
