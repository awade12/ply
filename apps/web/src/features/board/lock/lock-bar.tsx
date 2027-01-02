export function LockBar({ onUnlock }: { onUnlock: () => void }) {
  return (
    <div className="flex h-13 items-center gap-6 rounded-2xl bg-selected pr-1.5 pl-4.5 font-normal text-ink-soft shadow-2xl shadow-black/40">
      <p className="min-w-0 truncate">
        <span className="font-medium text-ink">Locked.</span> You can look around.
      </p>
      <button
        type="button"
        onClick={onUnlock}
        className="h-10 shrink-0 rounded-[11px] bg-ink/12 px-4 font-medium text-ink transition-colors hover:bg-ink/18"
      >
        Unlock
      </button>
    </div>
  )
}
