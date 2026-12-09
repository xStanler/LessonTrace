import type { ComponentProps } from 'react'
import { motion } from 'motion/react'
import { ease, rise } from '@/app/motion'

/**
 * A page section whose content fades and rises once as it scrolls into view,
 * the way product pages unfold. The section's own band stays put; only the
 * content moves, and only a few pixels.
 */
export function RevealSection({ children, ...props }: ComponentProps<'section'>) {
  return (
    <section {...props}>
      <motion.div
        initial={{ opacity: 0, y: rise * 3 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '0px 0px -12% 0px' }}
        transition={{ duration: 0.6, ease }}
      >
        {children}
      </motion.div>
    </section>
  )
}
