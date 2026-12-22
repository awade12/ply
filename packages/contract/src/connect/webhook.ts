import { z } from 'zod'

export const webhookTopics = ['moves', 'issues', 'comments', 'projects', 'cycles'] as const

export type WebhookTopic = (typeof webhookTopics)[number]

export const createWebhookInput = z.object({
  url: z
    .url({ protocol: /^https?$/, message: 'Use an address that starts with https://' })
    .max(2000),
  topics: z.array(z.enum(webhookTopics)).min(1, 'Choose at least one thing to hear about'),
})

export const updateWebhookInput = createWebhookInput.extend({ isOn: z.boolean() }).partial()

export type CreateWebhookInput = z.infer<typeof createWebhookInput>
export type UpdateWebhookInput = z.infer<typeof updateWebhookInput>
