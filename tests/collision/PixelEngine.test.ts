import { describe, it, expect, vi } from 'vitest'
import { PixelEngine } from '../../src/collision/PixelEngine'
import { SceneManager } from '../../src/core/SceneManager'
import type { DisplayConfig, Sprite, SceneObjectConfig } from '../../src/types/index'

const makeSprite = (pixels: [number, number, string][], width = 4, height = 4): Sprite => ({
  width,
  height,
  frameRate: 10,
  frames: [{ index: 0, pixels: Object.freeze(pixels) as Sprite['frames'][number]['pixels'] }],
})

const makeConfig = (overrides: Partial<SceneObjectConfig> = {}): SceneObjectConfig => ({
  sprite: makeSprite([[0, 0, '#fff']]),
  ...overrides,
})

const display: DisplayConfig = { width: 80, height: 60, dotSize: 4 }

describe('PixelEngine', () => {
  it('AABB重なりあり＋ピクセル重なりあり → collision イベント発行', () => {
    // a: (0,0) にピクセルあり、b: (0,0) 配置でピクセルが重なる
    const spriteA = makeSprite([[2, 2, '#f00']])
    const spriteB = makeSprite([[0, 0, '#0f0']]) // bの(0,0)はworld座標(2,2) → aの(2,2)と一致

    const scene = new SceneManager()
    scene.add({ id: 'a', x: 0, y: 0, sprite: spriteA })
    scene.add({ id: 'b', x: 2, y: 2, sprite: spriteB })

    const engine = new PixelEngine(scene, display)
    const fn = vi.fn()
    engine.events.on('collision', fn)
    engine.check()

    expect(fn).toHaveBeenCalledOnce()
  })

  it('AABB重なりあり＋ピクセル重なりなし → collision イベント未発行', () => {
    // 矩形は重なるが、実際のピクセルが異なる位置にある（スパース配置）
    const spriteA = makeSprite([[0, 0, '#f00']]) // aのworld: (0,0)
    const spriteB = makeSprite([[3, 3, '#0f0']]) // bのworld: (2+3, 2+3) = (5,5)

    const scene = new SceneManager()
    scene.add({ id: 'a', x: 0, y: 0, sprite: spriteA })
    scene.add({ id: 'b', x: 2, y: 2, sprite: spriteB }) // AABBは重なる

    const engine = new PixelEngine(scene, display)
    const fn = vi.fn()
    engine.events.on('collision', fn)
    engine.check()

    expect(fn).not.toHaveBeenCalled()
  })

  it('画面外のオブジェクトで outofbounds イベントが発行される', () => {
    const scene = new SceneManager()
    scene.add(makeConfig({ id: 'a', x: 80, y: 0 })) // display.width境界の外

    const engine = new PixelEngine(scene, display)
    const fn = vi.fn()
    engine.events.on('outofbounds', fn)
    engine.check()

    expect(fn).toHaveBeenCalledOnce()
    expect(fn.mock.calls[0][0].type).toBe('outofbounds')
  })

  it('重ならないオブジェクトでは collision イベントが発行されない', () => {
    const scene = new SceneManager()
    scene.add(makeConfig({ id: 'a', x: 0, y: 0 }))
    scene.add(makeConfig({ id: 'b', x: 20, y: 20 }))

    const engine = new PixelEngine(scene, display)
    const fn = vi.fn()
    engine.events.on('collision', fn)
    engine.check()

    expect(fn).not.toHaveBeenCalled()
  })

  it('invisible なオブジェクトは判定から除外される', () => {
    const spriteA = makeSprite([[2, 2, '#f00']])
    const spriteB = makeSprite([[0, 0, '#0f0']])

    const scene = new SceneManager()
    scene.add({ id: 'a', x: 0, y: 0, sprite: spriteA, visible: false })
    scene.add({ id: 'b', x: 2, y: 2, sprite: spriteB })

    const engine = new PixelEngine(scene, display)
    const fn = vi.fn()
    engine.events.on('collision', fn)
    engine.check()

    expect(fn).not.toHaveBeenCalled()
  })
})
