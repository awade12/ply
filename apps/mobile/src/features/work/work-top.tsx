import type { Team } from '@tracker/client'
import { useState } from 'react'
import { View } from 'react-native'
import { Press } from '../../shared/button/press.tsx'
import { chooseTeam } from '../../shared/choice/issue-choices.tsx'
import { Icon } from '../../shared/mark/icon.tsx'
import { TeamArt } from '../../shared/mark/who/team-art.tsx'
import { ChoiceSheet } from '../../shared/sheet/choice-sheet.tsx'
import { Field } from '../../shared/text/field.tsx'
import { Title } from '../../shared/text/words.tsx'

type WorkTopProps = {
  team: Team
  teams: Team[]
  search: string
  onSearch: (search: string) => void
  onChooseTeam: (id: string) => void
}

export function WorkTop({ team, teams, search, onSearch, onChooseTeam }: WorkTopProps) {
  const [isSearching, setIsSearching] = useState(false)
  const [isChoosing, setIsChoosing] = useState(false)
  const canChoose = teams.length > 1

  function stopSearching() {
    onSearch('')
    setIsSearching(false)
  }

  return (
    <View className="h-14 flex-row items-center gap-3 px-6">
      {isSearching ? (
        <>
          <Icon name="search" className="size-6 text-ink-soft" />
          <Field
            label={`Search ${team.name}`}
            autoFocus
            value={search}
            onChangeText={onSearch}
            autoCorrect={false}
            enterKeyHint="search"
            inputMode="search"
            className="h-12 flex-1 font-sans text-[20px] leading-6 tracking-[0px] text-ink"
          />
        </>
      ) : (
        <Press
          label={`Team ${team.name}`}
          accessibilityHint={canChoose ? 'Switches teams' : undefined}
          disabled={!canChoose}
          onPress={() => setIsChoosing(true)}
          className="flex-1 flex-row items-center gap-3"
        >
          <TeamArt place={team.place} className="size-9" />
          <Title numberOfLines={1} className="shrink text-[34px] leading-10 tracking-[-0.85px]">
            {team.name}
          </Title>
          {canChoose && <Icon name="switch" className="size-5.5 text-ink-soft" />}
        </Press>
      )}
      <Press
        label={isSearching ? 'Stop searching' : 'Search'}
        hitSlop={8}
        onPress={() => (isSearching ? stopSearching() : setIsSearching(true))}
        className="size-11 items-end justify-center"
      >
        <Icon name={isSearching ? 'close' : 'search'} className="size-6.5 text-ink" />
      </Press>
      <ChoiceSheet
        title="Teams"
        isOpen={isChoosing}
        choices={chooseTeam(teams)}
        selected={[team.id]}
        onClose={() => setIsChoosing(false)}
        onChoose={(id) => {
          onChooseTeam(id)
          setIsChoosing(false)
        }}
      />
    </View>
  )
}
