import { Linking, Share } from 'react-native'
import { useWork } from '../../../shared/data/work.tsx'
import { Icon } from '../../../shared/mark/icon.tsx'
import { ChoiceSheet } from '../../../shared/sheet/choice-sheet.tsx'
import { type AskAbout, openAsk } from '../../ask/open-ask.ts'

const choices = [
  { value: 'ask' as const, label: 'Ask Ply about it', mark: <Icon name="speech" /> },
  { value: 'share' as const, label: 'Share link', mark: <Icon name="link" /> },
  { value: 'open' as const, label: 'Open in the browser', mark: <Icon name="globe" /> },
]

type MorePlacesProps = {
  title: string
  path: string
  about: AskAbout
  isOpen: boolean
  onClose: () => void
}

export function MorePlaces({ title, path, about, isOpen, onClose }: MorePlacesProps) {
  const { session } = useWork()
  const url = `${session.address}${path}`
  return (
    <ChoiceSheet
      title={title}
      isOpen={isOpen}
      choices={choices}
      selected={[]}
      onClose={onClose}
      onChoose={(choice) => {
        onClose()
        if (choice === 'ask') openAsk(about)
        else if (choice === 'open') void Linking.openURL(url)
        else setTimeout(() => void Share.share({ url }), 450)
      }}
    />
  )
}
