const EMPTY_DOCK_STORE = Object.freeze({
  getServerSnapshot: () => false,
  getSnapshot: () => false,
  setTarget: (_: HTMLElement | null) => {},
  subscribe: () => () => {},
})

function createDockStore() {
  let stopObserving: (() => void) | null = null
  let target: HTMLElement | null = null
  let visible = false

  const { cancelFrame, startFrame } = createFrame()
  const listeners = new Set<() => void>()

  function notify() {
    listeners.forEach((listener) => listener())
  }

  function setVisible(next: boolean) {
    if (visible === next) return
    visible = next
    notify()
  }

  function updateDock() {
    const element = target
    if (!element) return

    const rect = element.getBoundingClientRect()

    // 页面滚动到底了
    const atBottom =
      window.scrollY + window.innerHeight >=
      document.documentElement.scrollHeight - 1

    // 编辑器顶部已离开视口
    const partiallyOut = rect.top < 0

    // Short pages cannot always scroll the editor fully out. Once the page
    // bottoms out and the editor has started leaving, keep the dock available.
    // Once shown, keep it until the editor's top edge returns so viewport
    // resizes, such as opening DevTools, cannot dismiss it.
    const nextVisible = visible
      ? partiallyOut
      : rect.bottom <= 0 || (atBottom && partiallyOut)

    setVisible(nextVisible)
  }

  return {
    ...EMPTY_DOCK_STORE,
    // dispose 只由 store 的所有者（Provider）在整体卸载时调用；内联编辑器自己卸载时只调用 setTarget(null)。
    // 因为dispose 补充了清理 listeners 这件事，其他的 setTarget 都做了
    dispose: () => {
      stopObserving?.()
      stopObserving = null

      cancelFrame()
      target = null
      visible = false

      listeners.clear()
    },
    getSnapshot: () => {
      return visible
    },
    setTarget: (next: HTMLElement | null) => {
      if (next === target) return

      stopObserving?.()
      stopObserving = null

      cancelFrame()
      target = next

      if (!next) {
        setVisible(false)
        return
      }

      const schedule = startFrame(updateDock)
      stopObserving = createObserver(next, schedule)

      updateDock()
      schedule()
    },
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }
}

function createFrame() {
  let frame: number | null = null
  return {
    cancelFrame: () => {
      if (frame !== null) {
        cancelAnimationFrame(frame)
        frame = null
      }
    },
    startFrame: (updateDock: () => void) => () => {
      if (frame === null) {
        frame = requestAnimationFrame(() => {
          frame = null
          updateDock()
        })
      }
    },
  }
}

function createObserver(element: HTMLElement, schedule: () => void) {
  const observer = new IntersectionObserver(schedule, { threshold: 0 })
  const documentObserver = new ResizeObserver(schedule)
  const resizeObserver = new ResizeObserver(schedule)

  observer.observe(element)
  window.addEventListener("scroll", schedule, { passive: true })
  window.addEventListener("resize", schedule)

  documentObserver.observe(document.documentElement)
  resizeObserver.observe(element)

  return () => {
    observer.disconnect()
    window.removeEventListener("scroll", schedule)
    window.removeEventListener("resize", schedule)

    documentObserver.disconnect()
    resizeObserver.disconnect()
  }
}

export { EMPTY_DOCK_STORE, createDockStore }
