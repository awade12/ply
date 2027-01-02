// The calendar marks today before anything is chosen, and iOS ignores a tap on a marked day, so today has its own button.
import DateTimePicker from '@react-native-community/datetimepicker'
import { describeToday, readDay, writeDay } from '@tracker/client'
import { styled } from 'nativewind'
import { View } from 'react-native'
import { Button } from '../button/button.tsx'
import { Sheet } from '../sheet/sheet.tsx'

type CalendarProps = { day: string; accentColor?: string; onPick: (day: string) => void }

function PlainCalendar({ day, accentColor, onPick }: CalendarProps) {
  return (
    <DateTimePicker
      mode="date"
      display="inline"
      themeVariant="dark"
      accentColor={accentColor}
      value={readDay(day)}
      onValueChange={(_, date) => onPick(writeDay(date))}
    />
  )
}

const Calendar = styled(PlainCalendar, {
  className: { target: false, nativeStyleMapping: { color: 'accentColor' } },
})

type DueSheetProps = {
  isOpen: boolean
  dueOn: string | null
  onChange: (dueOn: string | null) => void
  onClose: () => void
}

export function DueSheet({ isOpen, dueOn, onChange, onClose }: DueSheetProps) {
  function choose(day: string | null) {
    onChange(day)
    onClose()
  }

  return (
    <Sheet title="When is it due?" isOpen={isOpen} onClose={onClose}>
      <View className="items-center px-4">
        <Calendar className="text-accent" day={dueOn ?? describeToday()} onPick={choose} />
      </View>
      <Button
        look="raised"
        className="mx-5 mt-2"
        onPress={() => choose(dueOn ? null : describeToday())}
      >
        {dueOn ? 'No due date' : 'Due today'}
      </Button>
    </Sheet>
  )
}
