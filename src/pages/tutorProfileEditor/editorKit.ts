/** Reads a chosen file as a data URI, so the demo can keep it in the browser. */
export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result)
      else reject(new Error('Could not read the file'))
    }
    reader.onerror = () => {
      reject(reader.error ?? new Error('Could not read the file'))
    }
    reader.readAsDataURL(file)
  })
}

/** A typed number, or NaN when blank, so the DataSource decides validity. */
export function parseNumber(text: string): number {
  return text.trim() === '' ? Number.NaN : Number(text.replace(',', '.'))
}

export const fieldLabelClassName = 'text-sm font-medium'
export const checkboxClassName = 'size-4 shrink-0 accent-primary'
export const listItemClassName =
  'flex flex-wrap items-start justify-between gap-3 rounded-lg border bg-background p-4'
export const formClassName = 'grid gap-4 rounded-lg border border-dashed bg-background p-4'
