import { describe, it, expect, vi, beforeEach } from 'vitest'
import { CanvasRenderer } from '../../src/renderer/CanvasRenderer'
import type { SceneObject, DisplayConfig, Sprite } from '../../src/types/index'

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

const config: DisplayConfig = { width: 10, height: 10, dotSize: 4, bgColor: '#111' }

const makeMockCtx = () => ({
  fillStyle: '' as string,
  fillRect: vi.fn(),
  imageSmoothingEnabled: true,
})

const makeMockCanvas = (ctx: ReturnType<typeof makeMockCtx>) =>
  ({ getContext: vi.fn().mockReturnValue(ctx) }) as unknown as HTMLCanvasElement

describe('CanvasRenderer', () => {
  let ctx: ReturnType<typeof makeMockCtx>
  let canvas: HTMLCanvasElement

  beforeEach(() => {
    ctx = makeMockCtx()
    canvas = makeMockCanvas(ctx)
  })

  it('constructor で imageSmoothingEnabled が false になる', () => {
    new CanvasRenderer(canvas, config)
    expect(ctx.imageSmoothingEnabled).toBe(false)
  })

  it('getContext が null の場合エラーを投げる', () => {
    const badCanvas = { getContext: vi.fn().mockReturnValue(null) } as unknown as HTMLCanvasElement
    expect(() => new CanvasRenderer(badCanvas, config)).toThrow()
  })

  it('clear() で背景色を塗る', () => {
    const renderer = new CanvasRenderer(canvas, config)
    renderer.clear()
    expect(ctx.fillStyle).toBe('#111')
    expect(ctx.fillRect).toHaveBeenCalledWith(0, 0, 40, 40)
  })

  it('bgColor 省略時は #000000 を使う', () => {
    const noColorConfig: DisplayConfig = { width: 5, height: 5, dotSize: 2 }
    const renderer = new CanvasRenderer(canvas, noColorConfig)
    renderer.clear()
    expect(ctx.fillStyle).toBe('#000000')
  })

  it('render() がオブジェクトを描画する', () => {
    const renderer = new CanvasRenderer(canvas, config)
    renderer.render([makeObject()])
    expect(ctx.fillRect).toHaveBeenCalled()
  })

  it('render() が Z 昇順に描画する', () => {
    const renderer = new CanvasRenderer(canvas, config)
    const paintedColors: string[] = []
    ctx.fillRect = vi.fn().mockImplementation(() => {
      if (ctx.fillStyle !== '#111') paintedColors.push(ctx.fillStyle)
    })

    const sprite1: Sprite = {
      width: 1, height: 1, frameRate: 12,
      frames: [{ index: 0, pixels: Object.freeze([[0, 0, '#f00']]) as Sprite['frames'][number]['pixels'] }],
    }
    const sprite2: Sprite = {
      width: 1, height: 1, frameRate: 12,
      frames: [{ index: 0, pixels: Object.freeze([[0, 0, '#0f0']]) as Sprite['frames'][number]['pixels'] }],
    }

    // z=1を先、z=0を後に渡しても z=0 が先に描画される
    renderer.render([
      makeObject({ z: 1, sprite: sprite1 }),
      makeObject({ z: 0, sprite: sprite2 }),
    ])

    expect(paintedColors[0]).toBe('#0f0') // z=0 が先
    expect(paintedColors[1]).toBe('#f00') // z=1 が後
  })
})
