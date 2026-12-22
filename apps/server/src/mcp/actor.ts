// Whoever the tools work as: usually a person through an app they connected, or an agent with its own key.
export type Actor = {
  id: string
  name: string
  organizationId: string
  agent: { responsibleId: string | null } | null
}
