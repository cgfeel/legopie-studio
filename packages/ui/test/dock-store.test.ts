import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import {
  createDockStore,
  EMPTY_DOCK_STORE,
} from "../src/web/prompt-editor/dockStore"

const VIEWPORT_HEIGHT = 800

function createWindowStub() {
  let scrollY = 0
  let innerHeight = VIEWPORT_HEIGHT
  const listeners = new Map<string, Set<(event: Event) => void>>()

  function emit(type: string) {
    const handlers = listeners.get(type)
    if (!handlers) return
    for (const handler of [...handlers]) handler(new Event(type))
  }

  return {
    get scrollY() {
      return scrollY
    },
    set scrollY(value: number) {
      scrollY = value
    },
    get innerHeight() {
      return innerHeight
    },
    set innerHeight(value: number) {
      innerHeight = value
    },
    addEventListener(type: string, listener: (event: Event) => void) {
      let handlers = listeners.get(type)
      if (!handlers) {
        handlers = new Set()
        listeners.set(type, handlers)
      }
      handlers.add(listener)
    },
    removeEventListener(type: string, listener: (event: Event) => void) {
      listeners.get(type)?.delete(listener)
    },
    emit,
    listenerCount(type: string) {
      return listeners.get(type)?.size ?? 0
    },
  }
}

function createFrameStub() {
  let nextId = 1
  const pending = new Map<number, FrameRequestCallback>()
  const request = vi.fn((callback: FrameRequestCallback) => {
    const id = nextId
    nextId += 1
    pending.set(id, callback)
    return id
  })
  const cancel = vi.fn((id: number) => {
    pending.delete(id)
  })

  return {
    request,
    cancel,
    count() {
      return pending.size
    },
    flush() {
      const callbacks = [...pending.values()]
      pending.clear()
      for (const callback of callbacks) callback(0)
    },
  }
}

function createTarget() {
  let rect = { top: 100, bottom: 300 }
  return {
    element: {
      getBoundingClientRect: () => rect as unknown as DOMRect,
    } as unknown as HTMLElement,
    setRect(next: { top: number; bottom: number }) {
      rect = next
    },
  }
}

function createHarness() {
  FakeIntersectionObserver.instances = []
  FakeResizeObserver.instances = []
  const windowStub = createWindowStub()
  const documentStub = { documentElement: { scrollHeight: 1600 } }
  const frames = createFrameStub()

  vi.stubGlobal("window", windowStub)
  vi.stubGlobal("document", documentStub)
  vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver)
  vi.stubGlobal("ResizeObserver", FakeResizeObserver)
  vi.stubGlobal("requestAnimationFrame", frames.request)
  vi.stubGlobal("cancelAnimationFrame", frames.cancel)

  return {
    window: windowStub,
    document: documentStub,
    frames,
    store: createDockStore(),
  }
}

class FakeIntersectionObserver {
  static instances: FakeIntersectionObserver[] = []

  disconnected = false
  readonly targets: Element[] = []
  private readonly callback: IntersectionObserverCallback

  constructor(callback: IntersectionObserverCallback) {
    this.callback = callback
    FakeIntersectionObserver.instances.push(this)
  }

  observe(target: Element) {
    this.targets.push(target)
  }

  disconnect() {
    this.disconnected = true
  }

  trigger() {
    if (this.disconnected) return
    this.callback([], this as unknown as IntersectionObserver)
  }
}

class FakeResizeObserver {
  static instances: FakeResizeObserver[] = []

  disconnected = false
  readonly targets: Element[] = []
  private readonly callback: ResizeObserverCallback

  constructor(callback: ResizeObserverCallback) {
    this.callback = callback
    FakeResizeObserver.instances.push(this)
  }

  observe(target: Element) {
    this.targets.push(target)
  }

  disconnect() {
    this.disconnected = true
  }

  trigger() {
    if (this.disconnected) return
    this.callback([], this as unknown as ResizeObserver)
  }
}

describe("EMPTY_DOCK_STORE", () => {
  it("stays hidden and ignores target updates", () => {
    const target = createTarget()
    const listener = vi.fn()
    const unsubscribe = EMPTY_DOCK_STORE.subscribe(listener)

    EMPTY_DOCK_STORE.setTarget(target.element)

    expect(EMPTY_DOCK_STORE.getSnapshot()).toBe(false)
    expect(EMPTY_DOCK_STORE.getServerSnapshot()).toBe(false)
    expect(listener).not.toHaveBeenCalled()
    expect(() => unsubscribe()).not.toThrow()
  })
})

describe("createDockStore", () => {
  let harness: ReturnType<typeof createHarness>

  beforeEach(() => {
    harness = createHarness()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("starts hidden and exposes a hidden server snapshot", () => {
    expect(harness.store.getSnapshot()).toBe(false)
    expect(harness.store.getServerSnapshot()).toBe(false)
  })

  it("shows after the editor fully leaves and hides after its top edge returns", () => {
    const { store, window: win, frames, document } = harness
    document.documentElement.scrollHeight = 1600
    const target = createTarget()
    const notifications: boolean[] = []
    store.subscribe(() => notifications.push(store.getSnapshot()))

    store.setTarget(target.element)
    frames.flush()
    expect(store.getSnapshot()).toBe(false)

    win.scrollY = 500
    target.setRect({ top: -400, bottom: -200 })
    win.emit("scroll")
    expect(notifications).toEqual([])
    frames.flush()
    expect(store.getSnapshot()).toBe(true)
    expect(notifications).toEqual([true])

    win.scrollY = 300
    target.setRect({ top: -150, bottom: 50 })
    win.emit("scroll")
    frames.flush()
    expect(store.getSnapshot()).toBe(true)
    expect(notifications).toEqual([true])

    win.scrollY = 0
    target.setRect({ top: 100, bottom: 300 })
    win.emit("scroll")
    frames.flush()
    expect(store.getSnapshot()).toBe(false)
    expect(notifications).toEqual([true, false])
  })

  it("shows on short pages only when the page ends with the editor top out", () => {
    const { store, window: win, frames, document } = harness
    document.documentElement.scrollHeight = 1000
    const target = createTarget()
    store.setTarget(target.element)
    frames.flush()

    win.scrollY = 150
    target.setRect({ top: -50, bottom: 150 })
    win.emit("scroll")
    frames.flush()
    expect(win.scrollY + win.innerHeight).toBeLessThan(
      document.documentElement.scrollHeight - 1
    )
    expect(store.getSnapshot()).toBe(false)

    win.scrollY = 200
    win.emit("scroll")
    frames.flush()
    expect(win.scrollY + win.innerHeight).toBeGreaterThanOrEqual(
      document.documentElement.scrollHeight - 1
    )
    expect(store.getSnapshot()).toBe(true)
  })

  it("keeps the dock visible through viewport changes until the editor top returns", () => {
    const { store, window: win, frames, document } = harness
    document.documentElement.scrollHeight = 1600
    const target = createTarget()
    store.setTarget(target.element)
    frames.flush()

    win.scrollY = 400
    target.setRect({ top: -300, bottom: -100 })
    FakeIntersectionObserver.instances.at(-1)?.trigger()
    frames.flush()
    expect(store.getSnapshot()).toBe(true)

    win.innerHeight = 500
    target.setRect({ top: -20, bottom: 180 })
    win.emit("resize")
    frames.flush()
    expect(store.getSnapshot()).toBe(true)

    target.setRect({ top: 0, bottom: 200 })
    FakeResizeObserver.instances.at(-1)?.trigger()
    frames.flush()
    expect(store.getSnapshot()).toBe(false)
  })

  it("coalesces event bursts into one animation frame and one notification", () => {
    const { store, window: win, frames, document } = harness
    document.documentElement.scrollHeight = 1600
    const target = createTarget()
    const notifications: boolean[] = []
    store.subscribe(() => notifications.push(store.getSnapshot()))
    store.setTarget(target.element)
    frames.flush()
    frames.request.mockClear()

    win.scrollY = 400
    target.setRect({ top: -300, bottom: -100 })
    win.emit("scroll")
    win.emit("scroll")
    win.emit("resize")
    FakeIntersectionObserver.instances.at(-1)?.trigger()
    FakeResizeObserver.instances.at(-1)?.trigger()

    expect(frames.count()).toBe(1)
    expect(frames.request).toHaveBeenCalledTimes(1)
    expect(notifications).toEqual([])
    frames.flush()
    expect(store.getSnapshot()).toBe(true)
    expect(notifications).toEqual([true])

    win.emit("scroll")
    frames.flush()
    expect(notifications).toEqual([true])
  })

  it("notifies every subscriber with the latest snapshot", () => {
    const { store, window: win, frames } = harness
    const target = createTarget()
    const first: boolean[] = []
    const second: boolean[] = []
    store.subscribe(() => first.push(store.getSnapshot()))
    store.subscribe(() => second.push(store.getSnapshot()))
    store.setTarget(target.element)
    frames.flush()

    win.scrollY = 500
    target.setRect({ top: -300, bottom: -100 })
    win.emit("scroll")
    frames.flush()
    expect(first).toEqual([true])
    expect(second).toEqual([true])

    win.scrollY = 0
    target.setRect({ top: 100, bottom: 300 })
    win.emit("scroll")
    frames.flush()
    expect(first).toEqual([true, false])
    expect(second).toEqual([true, false])
  })

  it("disconnects observers and removes listeners when the target changes or clears", () => {
    const { store, window: win, frames } = harness
    const first = createTarget()
    const second = createTarget()
    store.setTarget(first.element)
    frames.flush()

    expect(FakeIntersectionObserver.instances).toHaveLength(1)
    expect(FakeResizeObserver.instances).toHaveLength(2)
    expect(FakeIntersectionObserver.instances[0]?.targets).toEqual([
      first.element,
    ])
    expect(win.listenerCount("scroll")).toBe(1)
    expect(win.listenerCount("resize")).toBe(1)

    store.setTarget(second.element)
    expect(FakeIntersectionObserver.instances).toHaveLength(2)
    expect(FakeIntersectionObserver.instances[0]?.disconnected).toBe(true)
    expect(FakeResizeObserver.instances[0]?.disconnected).toBe(true)
    expect(FakeResizeObserver.instances[1]?.disconnected).toBe(true)
    expect(FakeIntersectionObserver.instances[1]?.disconnected).toBe(false)
    expect(win.listenerCount("scroll")).toBe(1)
    expect(win.listenerCount("resize")).toBe(1)
    frames.flush()

    win.emit("scroll")
    expect(frames.count()).toBe(1)
    store.setTarget(null)
    expect(frames.count()).toBe(0)
    expect(win.listenerCount("scroll")).toBe(0)
    expect(win.listenerCount("resize")).toBe(0)
    expect(
      FakeIntersectionObserver.instances.every(
        (observer) => observer.disconnected
      )
    ).toBe(true)
    expect(
      FakeResizeObserver.instances.every((observer) => observer.disconnected)
    ).toBe(true)
    expect(store.getSnapshot()).toBe(false)
  })

  it("clears resources on dispose without notifying and stays reusable", () => {
    const { store, window: win, frames } = harness
    const target = createTarget()
    const notifications: boolean[] = []
    const unsubscribe = store.subscribe(() => {
      notifications.push(store.getSnapshot())
    })
    store.setTarget(target.element)
    frames.flush()

    win.scrollY = 500
    target.setRect({ top: -300, bottom: -100 })
    win.emit("scroll")
    frames.flush()
    expect(store.getSnapshot()).toBe(true)
    expect(notifications).toEqual([true])

    win.emit("scroll")
    expect(frames.count()).toBe(1)
    store.dispose()
    expect(frames.count()).toBe(0)
    expect(store.getSnapshot()).toBe(false)
    expect(notifications).toEqual([true])
    expect(win.listenerCount("scroll")).toBe(0)
    expect(win.listenerCount("resize")).toBe(0)
    expect(
      FakeIntersectionObserver.instances.every(
        (observer) => observer.disconnected
      )
    ).toBe(true)
    expect(
      FakeResizeObserver.instances.every((observer) => observer.disconnected)
    ).toBe(true)

    unsubscribe()
    let resubscribed = 0
    store.subscribe(() => {
      resubscribed += 1
    })
    const next = createTarget()
    win.scrollY = 500
    next.setRect({ top: -300, bottom: -100 })
    store.setTarget(next.element)
    frames.flush()
    expect(store.getSnapshot()).toBe(true)
    expect(resubscribed).toBe(1)

    win.scrollY = 0
    next.setRect({ top: 100, bottom: 300 })
    win.emit("scroll")
    frames.flush()
    expect(store.getSnapshot()).toBe(false)
    expect(resubscribed).toBe(2)
  })
})
