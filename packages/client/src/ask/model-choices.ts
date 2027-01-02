import type { ChatModel } from '@tracker/contract'

export const modelChoices: { model: ChatModel; hint: string }[] = [
  { model: 'claude-fable-5-2', hint: 'For the hardest work. Costs the most' },
  { model: 'claude-opus-5-6', hint: 'For bigger jobs that need care' },
  { model: 'claude-sonnet-5-6', hint: 'Good for most things. Half the price of Opus' },
  { model: 'claude-haiku-5-5', hint: 'For quick questions. Costs the least' },
]
