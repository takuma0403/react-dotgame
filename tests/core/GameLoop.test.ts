import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { GameLoop } from '../../src/core/GameLoop'

describe('GameLoop', () => {
  let rafCallbacks: Map<number, FrameRequestCallback>
  let rafId: number

  beforeEach(() => {
    rafCallbacks = new Map()
    rafId = 0
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      const id = ++rafId
      rafCallbacks.set(id, cb)
      return id
    })
    vi.stubGlobal('cancelAnimationFrame', (id: number) => {
      rafCallbacks.delete(id)
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  const tick = (timestamp: number) => {
    const cbs = [...rafCallbacks.values()]
    rafCallbacks.clear()
    cbs.forEach((cb) => cb(timestamp))
  }

  it('start() で running が true になる', () => {
    const loop = new GameLoop(60, vi.fn())
    loop.start()
    expect(loop.running).toBe(true)
    loop.stop()
  })

  it('stop() で running が false になる', () => {
    const loop = new GameLoop(60, vi.fn())
    loop.start()
    loop.stop()
    expect(loop.running).toBe(false)
  })

  it('最初のフレームでは onTick が呼ばれない', () => {
    const onTick = vi.fn()
    const loop = new GameLoop(60, onTick)
    loop.start()
    tick(0)
    expect(onTick).not.toHaveBeenCalled()
    loop.stop()
  })

  it('2フレーム目以降で onTick に dt が渡される', () => {
    const onTick = vi.fn()
    const loop = new GameLoop(60, onTick)
    loop.start()
    tick(0)
    tick(16)
    expect(onTick).toHaveBeenCalledWith(expect.closeTo(0.016, 3))
    loop.stop()
  })

  it('dt は maxDelta（1/fps*3）でキャップされる', () => {
    const onTick = vi.fn()
    const loop = new GameLoop(60, onTick) // maxDelta = 1/60*3 ≈ 0.05秒
    loop.start()
    tick(0)
    tick(1000) // 1秒のスパイク
    const dt = onTick.mock.calls[0][0] as number
    expect(dt).toBeLessThanOrEqual(1 / 60 * 3 + 0.001)
    loop.stop()
  })

  it('start() を複数回呼んでも二重起動しない', () => {
    const onTick = vi.fn()
    const loop = new GameLoop(60, onTick)
    loop.start()
    const countBefore = rafCallbacks.size
    loop.start()
    expect(rafCallbacks.size).toBe(countBefore)
    loop.stop()
  })

  it('stop() 後に tick しても onTick が呼ばれない', () => {
    const onTick = vi.fn()
    const loop = new GameLoop(60, onTick)
    loop.start()
    tick(0)
    loop.stop()
    tick(16)
    expect(onTick).not.toHaveBeenCalled()
  })
})
