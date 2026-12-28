import { type MemberRole, memberRoles } from '@tracker/contract'
import { Button } from '../../../../shared/ui/button.tsx'
import { ChoiceMenu } from '../../../../shared/ui/choice-menu.tsx'

const roleNames = new Map<string | null, string>([
  ['owner', 'Owner'],
  ['admin', 'Admin'],
  ['member', 'Member'],
])

export const nameRole = (role: string | null) => roleNames.get(role) ?? 'Member'

type RoleMenuProps = {
  label: string
  role: string
  canGiveOwner: boolean
  className?: string
  isDisabled?: boolean
  onChoose: (role: MemberRole) => void
  onChangeEmail?: () => void
  onRemove?: () => void
}

export function RoleMenu(props: RoleMenuProps) {
  const { label, role, canGiveOwner, className = '', isDisabled, onChoose } = props
  const { onChangeEmail, onRemove } = props
  const roles = memberRoles.filter((each) => each !== 'owner' || canGiveOwner)
  return (
    <ChoiceMenu<string>
      trigger={
        <Button
          look="bare"
          className={`shrink-0 font-normal ${className}`}
          disabled={isDisabled}
          aria-label={`${label}: ${nameRole(role)}`}
        >
          {nameRole(role)}
        </Button>
      }
      selected={role}
      choices={[
        ...roles.map((value) => ({ value, label: nameRole(value), mark: null })),
        ...(onChangeEmail ? [{ value: 'email', label: 'Change email…', mark: null }] : []),
        ...(onRemove ? [{ value: 'remove', label: 'Remove…', mark: null }] : []),
      ]}
      onChoose={(value) => {
        const chosen = roles.find((each) => each === value)
        if (chosen && chosen !== role) onChoose(chosen)
        else if (value === 'email') onChangeEmail?.()
        else if (value === 'remove') onRemove?.()
      }}
    />
  )
}
