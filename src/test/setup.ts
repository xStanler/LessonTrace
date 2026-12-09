import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

afterEach(() => {
  cleanup()
})

/**
 * jsdom has no IntersectionObserver, which motion's `whileInView` uses for
 * scroll reveals. This one reports every element as in view at once, so
 * revealed content is there for the tests as it is for a reader.
 */
class InViewObserver {
  readonly root = null
  readonly rootMargin = '0px'
  readonly scrollMargin = '0px'
  readonly thresholds = [0]
  private readonly callback: IntersectionObserverCallback
  constructor(callback: IntersectionObserverCallback) {
    this.callback = callback
  }
  observe(target: Element) {
    const entry = { isIntersecting: true, intersectionRatio: 1, target } as IntersectionObserverEntry
    this.callback([entry], this)
  }
  unobserve() {
    // Nothing to stop: every element is reported once, on observe.
  }
  disconnect() {
    // As unobserve.
  }
  takeRecords(): IntersectionObserverEntry[] {
    return []
  }
}
globalThis.IntersectionObserver = InViewObserver

// jsdom lays nothing out, so it has no scrolling: navigation's scroll calls do nothing.
window.scrollTo = () => undefined
Element.prototype.scrollIntoView = () => undefined
