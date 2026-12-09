import type { Transition } from 'motion/react'

/**
 * The app's one easing curve and its few durations, so every animation
 * feels like part of one system: short for feedback, longer for entrances.
 */
export const ease = [0.22, 1, 0.36, 1] as const

export const enter: Transition = { duration: 0.32, ease }
export const feedback: Transition = { duration: 0.16, ease }

/** How far content rises as it fades in, in pixels. */
export const rise = 6

/** Props for a motion element that fades and rises in once, when loaded content replaces its skeleton. */
export const fadeIn = {
  initial: { opacity: 0, y: rise },
  animate: { opacity: 1, y: 0 },
  transition: enter,
}
