import type { WebhookTopic } from '@tracker/contract'

export const topicNames: Record<WebhookTopic, { name: string; about: string }> = {
  moves: { name: 'Moves', about: 'It becomes someone’s move' },
  issues: { name: 'Issues', about: 'Created, changed, passed, deleted or restored' },
  comments: { name: 'Comments', about: 'Someone comments on an issue' },
  projects: { name: 'Projects', about: 'Created, changed, deleted or restored' },
  cycles: { name: 'Cycles', about: 'Started or finished' },
}
