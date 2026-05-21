import { describe, it, expect, vi } from 'vitest'
import { paintObject } from '../../src/renderer/DotPainter'
import type { SceneObject, Sprite } from '../../src/types/index'

const makeSprite = (pixels: [number, number, string][]): Sprite => ({
  width: 4,
  height: 4,
  frameRate: 12,
  frames: [{ index: 0, pixels: Object.freeze(pixels) as Sprite['frames'][number]['pixels'] }],
})

const makeObject = (overrides: Partial<SceneObject> = {}): SceneObject => ({
  id: 'obj',
  x: 0,
  y: 0,
  vx: 0,
  vy: 0,
  visible: true,
  z: 0,
  currentFrame: 0,
  sprite: makeSprite([[0, 0, '#fff']]),
  ...overrides,
})

const makeMockCtx = () => ({
  fillStyle: '' as string,
  fillRect: vi.fn(),
})

describe('paintObject', () => {
  it('各ピクセルを fillRect で描画する', () => {
    const ctx = makeMockCtx()
    const obj = makeObject({ sprite: makeSprite([[0, 0, '#fff'], [1, 1, '#000']]) })
    paintObject(ctx as unknown as CanvasRenderingContext2D, obj, 4)
    expect(ctx.fillRect).toHaveBeenCalledTimes(2)
  })

  it('正しい座標でドットを描画する', () => {
    const ctx = makeMockCtx()
    const obj = makeObject({ x: 2, y: 3, sprite: makeSprite([[1, 0, '#f00']]) })
    paintObject(ctx as unknown as CanvasRenderingContext2D, obj, 4)
    expect(ctx.fillRect).toHaveBeenCalledWith(12, 12, 4, 4) // (2+1)*4=12, (3+0)*4=12
  })

  it('visible が false のとき描画しない', () => {
    const ctx = makeMockCtx()
    const obj = makeObject({ visible: false })
    paintObject(ctx as unknown as CanvasRenderingContext2D, obj, 4)
    expect(ctx.fillRect).not.toHaveBeenCalled()
  })

  it('dotSize に応じてスケールされる', () => {
    const ctx = makeMockCtx()
    const obj = makeObject({ x: 0, y: 0, sprite: makeSprite([[0, 0, '#fff']]) })
    paintObject(ctx as unknown as CanvasRenderingContext2D, obj, 8)
    expect(ctx.fillRect).toHaveBeenCalledWith(0, 0, 8, 8)
  })

  it('fillStyle に色が設定される', () => {
    const ctx = makeMockCtx()
    const obj = makeObject({ sprite: makeSprite([[0, 0, '#abc']]) })
    paintObject(ctx as unknown as CanvasRenderingContext2D, obj, 4)
    expect(ctx.fillStyle).toBe('#abc')
  })

  it('currentFrame に対応するフレームを描画する', () => {
    const ctx = makeMockCtx()
    const sprite: Sprite = {
      width: 2,
      height: 2,
      frameRate: 12,
      frames: [
        { index: 0, pixels: Object.freeze([[0, 0, '#fff']]) as Sprite['frames'][number]['pixels'] },
        { index: 1, pixels: Object.freeze([[1, 1, '#000']]) as Sprite['frames'][number]['pixels'] },
      ],
    }
    const obj = makeObject({ sprite, currentFrame: 1 })
    paintObject(ctx as unknown as CanvasRenderingContext2D, obj, 4)
    expect(ctx.fillStyle).toBe('#000')
    expect(ctx.fillRect).toHaveBeenCalledWith(4, 4, 4, 4)
  })
})
