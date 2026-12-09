import type { DataSource } from './DataSource'

/** Reads that stay instant, because the whole app waits on them before it can render. */
const instant = new Set<string>(['getSessionUser'])

/**
 * Wraps a DataSource so its reads (`get…`, `list…`, `search…`) answer after
 * `ms`, like a network-backed one would. The demo uses it so loading states
 * (skeletons) are seen as they will be with a real backend; writes stay
 * instant, and tests use the DataSource unwrapped.
 */
export function withLatency(dataSource: DataSource, ms: number): DataSource {
  return new Proxy(dataSource, {
    get(target, property, receiver) {
      const value: unknown = Reflect.get(target, property, receiver)
      if (
        typeof value !== 'function' ||
        typeof property !== 'string' ||
        instant.has(property) ||
        !/^(get|list|search)/.test(property)
      ) {
        return value
      }
      return async (...args: unknown[]) => {
        const result: unknown = await (value as (...a: unknown[]) => Promise<unknown>).apply(
          target,
          args,
        )
        await new Promise((resolve) => setTimeout(resolve, ms))
        return result
      }
    },
  })
}
