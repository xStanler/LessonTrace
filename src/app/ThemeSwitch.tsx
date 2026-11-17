import { Monitor, Moon, Sun, type LucideIcon } from 'lucide-react'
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
    <fieldset className="flex items-center gap-0.5 rounded-lg border p-0.5">
      <legend className="sr-only">Motyw</legend>
      {options.map((option) => (
        <label
          key={option.value}
          title={option.label}
          className="flex size-7 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground has-checked:bg-muted has-checked:text-foreground has-focus-visible:ring-2 has-focus-visible:ring-ring"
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
          <option.icon className="size-4" aria-hidden />
          <span className="sr-only">{option.label}</span>
        </label>
      ))}
    </fieldset>
  )
}
