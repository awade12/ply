import type { Workspace } from '../workspace-queries.ts'

type WorkspaceLogoProps = {
  workspace: Pick<Workspace, 'name' | 'logoId'>
  source?: string
  isLarge?: boolean
}

export function WorkspaceLogo({ workspace, source, isLarge = false }: WorkspaceLogoProps) {
  const { name, logoId } = workspace
  const address = source ?? (logoId && `/api/images/${logoId}`)
  const size = isLarge ? 'size-14 rounded-[14px] text-2xl' : 'size-5 rounded-[6px] text-[11px]'
  if (address) {
    return (
      <img
        src={address}
        alt=""
        draggable={false}
        className={`shrink-0 outline outline-ink/12 -outline-offset-1 ${size}`}
      />
    )
  }
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center bg-accent font-bold text-accent-ink ${size}`}
    >
      {name.charAt(0).toUpperCase()}
    </span>
  )
}
