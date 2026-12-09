import { useEffect, useRef, useState, type ReactNode } from 'react'
import { motion } from 'motion/react'
import { cn } from '@/lib/utils'
import { feedback } from './motion'

/**
 * A header button that opens a small panel below it. Closes on Escape, on a
 * click outside, or when the content calls `close`.
 */
export function HeaderPopover({
  label,
  trigger,
  triggerClassName,
  children,
  onOpen,
}: {
  /** The trigger's accessible name. */
  label: string
  trigger: ReactNode
  triggerClassName?: string
  children: (close: () => void) => ReactNode
  onOpen?: () => void
}) {
  const [open, setOpen] = useState(false)
  const container = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    function onPointerDown(event: PointerEvent) {
      if (!container.current?.contains(event.target as Node)) setOpen(false)
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  return (
    <div ref={container} className="relative">
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        onClick={() => {
          if (!open) onOpen?.()
          setOpen(!open)
        }}
        className={cn(
          'relative flex items-center justify-center rounded-lg text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring aria-expanded:bg-muted aria-expanded:text-foreground',
          triggerClassName,
        )}
      >
        {trigger}
      </button>
      {open && (
        // Opens with a short fade and rise from under its trigger; closes at once.
        <motion.div
          initial={{ opacity: 0, y: -4, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={feedback}
          style={{ transformOrigin: 'top right' }}
          className="absolute top-full right-0 z-50 mt-2 w-[min(20rem,calc(100vw-2rem))] rounded-2xl border bg-popover p-2 text-popover-foreground shadow-dialog"
        >
          {children(() => {
            setOpen(false)
          })}
        </motion.div>
      )}
    </div>
  )
}
