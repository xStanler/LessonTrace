import { useEffect, useRef } from 'react'
import { animate, useReducedMotion } from 'motion/react'
import { ease } from '@/app/motion'

/**
 * A number that counts up to its value when it appears or changes. The final
 * value is in the DOM from the first render, so readers and tests see it at once.
 */
export function CountUp({ value, suffix = '' }: { value: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const from = useRef(0)
  const reduced = useReducedMotion()

  useEffect(() => {
    const node = ref.current
    if (node === null || reduced === true) return
    const controls = animate(from.current, value, {
      duration: 0.9,
      ease,
      onUpdate: (latest) => {
        node.textContent = `${String(Math.round(latest))}${suffix}`
      },
    })
    from.current = value
    return () => {
      controls.stop()
    }
  }, [value, suffix, reduced])

  return (
    <span ref={ref} className="tabular-nums">
      {`${String(value)}${suffix}`}
    </span>
  )
}
