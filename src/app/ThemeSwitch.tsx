import { Monitor, Moon, Sun, type LucideIcon } from 'lucide-react'
import { motion } from 'motion/react'
import { ease } from './motion'
import { useTheme, type ThemePreference } from './theme'

const options: { value: ThemePreference; label: string; icon: LucideIcon }[] = [
  { value: 'light', label: 'Jasny', icon: Sun },
  { value: 'dark', label: 'Ciemny', icon: Moon },
  { value: 'system', label: 'Systemowy', icon: Monitor },
]

/** Header switch: Jasny / Ciemny / Systemowy, as native radios. */
export function ThemeSwitch() {
  const { preference, setPreference } = useTheme()

  return (
    <fieldset className="isolate flex items-center gap-0.5 rounded-lg bg-muted p-0.5">
      <legend className="sr-only">Motyw</legend>
      {options.map((option) => (
        <label
          key={option.value}
          title={option.label}
          className="flex size-8 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground relative has-checked:text-foreground has-focus-visible:ring-2 has-focus-visible:ring-ring"
        >
          <input
            type="radio"
            name="motyw"
            value={option.value}
            checked={preference === option.value}
            onChange={() => {
              setPreference(option.value)
            }}
            className="sr-only"
          />
          {/* The card under the chosen icon slides between them, like a segmented control. */}
          {preference === option.value && (
            <motion.span
              layoutId="theme-thumb"
              aria-hidden
              className="absolute inset-0 -z-10 rounded-md bg-card shadow-xs"
              transition={{ duration: 0.3, ease }}
            />
          )}
          <option.icon className="size-4" aria-hidden />
          <span className="sr-only">{option.label}</span>
        </label>
      ))}
    </fieldset>
  )
}
