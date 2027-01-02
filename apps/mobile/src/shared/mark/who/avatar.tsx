import { findPersonColor, type Person } from '@tracker/client'
import { View } from 'react-native'
import { Words } from '../../text/words.tsx'
import { Icon } from '../icon.tsx'

const sizes = {
  small: { box: 'size-7', agent: 'rounded-lg', letter: 'text-xs', icon: 'size-4 text-ink' },
  medium: { box: 'size-8', agent: 'rounded-lg', letter: 'text-sm', icon: 'size-5 text-ink' },
  large: { box: 'size-12.5', agent: 'rounded-xl', letter: 'text-xl', icon: 'size-7 text-ink' },
}

type AvatarProps = {
  person?: Pick<Person, 'id' | 'name' | 'isAgent'>
  size?: keyof typeof sizes
}

export function Avatar({ person, size = 'medium' }: AvatarProps) {
  const { box, agent, letter, icon } = sizes[size]
  if (!person) {
    return (
      <View
        key="nobody"
        className={`shrink-0 rounded-full border border-dashed border-quiet ${box}`}
      />
    )
  }
  if (person.isAgent) {
    return (
      <View key="agent" className={`shrink-0 items-center justify-center bg-chip ${box} ${agent}`}>
        <Icon name="agent" className={icon} />
      </View>
    )
  }
  return (
    <View
      key="person"
      accessibilityElementsHidden
      style={{ backgroundColor: findPersonColor(person.id) }}
      className={`shrink-0 items-center justify-center rounded-full ${box}`}
    >
      <Words allowFontScaling={false} className={`font-semibold text-white ${letter}`}>
        {person.name.charAt(0).toUpperCase()}
      </Words>
    </View>
  )
}
