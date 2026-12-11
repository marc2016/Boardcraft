import { cn } from '@/lib/utils'

/**
 * The picture on top of a board tile. Until boards have content, it is a
 * placeholder: a piece of drafting board with a few shapes.
 */
export function BoardPreview({ className }: { className?: string }) {
  return (
    <div
      data-slot="board-preview"
      data-placeholder="true"
      aria-hidden="true"
      className={cn(
        'relative aspect-[16/10] overflow-hidden bg-[linear-gradient(var(--color-border)_1px,transparent_1px),linear-gradient(90deg,var(--color-border)_1px,transparent_1px)] bg-white/70 bg-size-[18px_18px]',
        className,
      )}
    >
      <svg
        viewBox="0 0 160 100"
        className="absolute inset-0 size-full text-primary"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      >
        <rect
          x="22"
          y="24"
          width="34"
          height="30"
          rx="3"
          fill="#fde68a"
          stroke="none"
        />
        <rect x="96" y="40" width="42" height="26" rx="5" opacity="0.55" />
        <path d="M58 40 C 74 40, 78 53, 94 53" opacity="0.55" />
        <path d="M89 49.5 94 53 88.5 56" opacity="0.55" />
      </svg>
    </div>
  )
}
