import { TabList, TabSlot, Tabs, TabTrigger } from 'expo-router/ui'
import { BottomBar } from '../../../features/shell/bottom-bar.tsx'
import { PageShade } from '../../../features/shell/page-shade.tsx'

export default function TabsLayout() {
  return (
    <Tabs className="flex-1 bg-canvas">
      <TabSlot />
      <BottomBar />
      <PageShade />
      <TabList className="hidden">
        <TabTrigger name="index" href="/" />
        <TabTrigger name="work" href="/work" />
        <TabTrigger name="notes" href="/notes" />
      </TabList>
    </Tabs>
  )
}
