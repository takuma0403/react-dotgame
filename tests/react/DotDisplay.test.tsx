import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render } from '@testing-library/react'
import { DotDisplay } from '../../src/react/DotDisplay'
import type { SceneObject, Sprite } from '../../src/types/index'

const makeSprite = (): Sprite => ({
  width: 1,
  height: 1,
  frameRate: 12,
  frames: [{ index: 0, pixels: Object.freeze([[0, 0, '#fff']]) as Sprite['frames'][number]['pixels'] }],
})

const makeObject = (overrides: Partial<SceneObject> = {}): SceneObject => ({
  id: 'obj',
  x: 0, y: 0, vx: 0, vy: 0,
  visible: true, z: 0, currentFrame: 0,
  sprite: makeSprite(),
  ...overrides,
})

describe('DotDisplay', () => {
  let rafCallbacks: FrameRequestCallback[]

  beforeEach(() => {
    rafCallbacks = []
    vi.spyOn(globalThis, 'requestAnimationFrame').mockImplementation((cb) => {
      rafCallbacks.push(cb)
      return rafCallbacks.length
    })
    vi.spyOn(globalThis, 'cancelAnimationFrame').mockImplementation(() => {})

    const mockCtx = {
      fillStyle: '',
      fillRect: vi.fn(),
      imageSmoothingEnabled: true,
    }
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      mockCtx as unknown as CanvasRenderingContext2D
    )
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('canvas 要素がレンダリングされる', () => {
    const { container } = render(<DotDisplay width={10} height={8} objects={[]} />)
    const canvas = container.querySelector('canvas')
    expect(canvas).not.toBeNull()
  })

  it('canvas のサイズが width * dotSize × height * dotSize になる', () => {
    const { container } = render(
      <DotDisplay width={10} height={8} dotSize={4} objects={[]} />
    )
    const canvas = container.querySelector('canvas')!
    expect(canvas.width).toBe(40)
    expect(canvas.height).toBe(32)
  })

  it('デフォルト dotSize=4 が適用される', () => {
    const { container } = render(<DotDisplay width={5} height={5} objects={[]} />)
    const canvas = container.querySelector('canvas')!
    expect(canvas.width).toBe(20)
    expect(canvas.height).toBe(20)
  })

  it('className と style が canvas に渡される', () => {
    const { container } = render(
      <DotDisplay width={4} height={4} objects={[]} className="game" style={{ border: '1px solid red' }} />
    )
    const canvas = container.querySelector('canvas')!
    expect(canvas.className).toBe('game')
    expect(canvas.style.border).toBe('1px solid red')
  })

  it('RAF ループが起動する', () => {
    render(<DotDisplay width={4} height={4} objects={[]} />)
    expect(rafCallbacks.length).toBeGreaterThan(0)
  })

  it('RAF コールバックが CanvasRenderer.render を呼ぶ', () => {
    const mockCtx = {
      fillStyle: '',
      fillRect: vi.fn(),
      imageSmoothingEnabled: true,
    }
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      mockCtx as unknown as CanvasRenderingContext2D
    )

    render(<DotDisplay width={4} height={4} objects={[makeObject()]} />)

    rafCallbacks[0](0)
    expect(mockCtx.fillRect).toHaveBeenCalled()
  })

  it('unmount 時に RAF がキャンセルされる', () => {
    const cancelSpy = vi.spyOn(globalThis, 'cancelAnimationFrame')
    const { unmount } = render(<DotDisplay width={4} height={4} objects={[]} />)
    unmount()
    expect(cancelSpy).toHaveBeenCalled()
  })
})
