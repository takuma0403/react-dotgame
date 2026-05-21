import { describe, it, expect, vi } from 'vitest'
import { AABBEngine } from '../../src/collision/AABBEngine'
import { SceneManager } from '../../src/core/SceneManager'
import type { DisplayConfig, Sprite, SceneObjectConfig } from '../../src/types/index'

const makeSprite = (width = 4, height = 4): Sprite => ({
  width,
  height,
  frameRate: 10,
  frames: [{ index: 0, pixels: Object.freeze([[0, 0, '#fff']]) as Sprite['frames'][number]['pixels'] }],
})

const makeConfig = (overrides: Partial<SceneObjectConfig> = {}): SceneObjectConfig => ({
  sprite: makeSprite(),
  ...overrides,
})

const display: DisplayConfig = { width: 80, height: 60, dotSize: 4 }

describe('AABBEngine', () => {
  it('重なるオブジェクトで collision イベントが発行される', () => {
    const scene = new SceneManager()
    scene.add(makeConfig({ id: 'a', x: 0, y: 0 }))
    scene.add(makeConfig({ id: 'b', x: 2, y: 2 })) // スプライト幅4なので重なる

    const engine = new AABBEngine(scene, display)
    const fn = vi.fn()
    engine.events.on('collision', fn)
    engine.check()

    expect(fn).toHaveBeenCalledOnce()
    const event = fn.mock.calls[0][0]
    expect(event.type).toBe('collision')
    expect([event.a.id, event.b.id]).toContain('a')
    expect([event.a.id, event.b.id]).toContain('b')
  })

  it('重ならないオブジェクトでは collision イベントが発行されない', () => {
    const scene = new SceneManager()
    scene.add(makeConfig({ id: 'a', x: 0, y: 0 }))
    scene.add(makeConfig({ id: 'b', x: 10, y: 10 })) // 離れている

    const engine = new AABBEngine(scene, display)
    const fn = vi.fn()
    engine.events.on('collision', fn)
    engine.check()

    expect(fn).not.toHaveBeenCalled()
  })

  it('画面外のオブジェクトで outofbounds イベントが発行される', () => {
    const scene = new SceneManager()
    scene.add(makeConfig({ id: 'a', x: -5, y: 0 })) // 完全に左外

    const engine = new AABBEngine(scene, display)
    const fn = vi.fn()
    engine.events.on('outofbounds', fn)
    engine.check()

    expect(fn).toHaveBeenCalledOnce()
    expect(fn.mock.calls[0][0].type).toBe('outofbounds')
    expect(fn.mock.calls[0][0].a.id).toBe('a')
  })

  it('画面内のオブジェクトでは outofbounds イベントが発行されない', () => {
    const scene = new SceneManager()
    scene.add(makeConfig({ id: 'a', x: 10, y: 10 }))

    const engine = new AABBEngine(scene, display)
    const fn = vi.fn()
    engine.events.on('outofbounds', fn)
    engine.check()

    expect(fn).not.toHaveBeenCalled()
  })

  it('pairs オプションで指定したペアのみ判定される', () => {
    const scene = new SceneManager()
    scene.add(makeConfig({ id: 'player', x: 0, y: 0 }))
    scene.add(makeConfig({ id: 'enemy', x: 2, y: 2 }))  // playerと重なる
    scene.add(makeConfig({ id: 'bullet', x: 2, y: 2 })) // playerと重なる

    const engine = new AABBEngine(scene, display, { pairs: [['player', 'enemy']] })
    const fn = vi.fn()
    engine.events.on('collision', fn)
    engine.check()

    expect(fn).toHaveBeenCalledOnce()
    const event = fn.mock.calls[0][0]
    expect([event.a.id, event.b.id]).toContain('player')
    expect([event.a.id, event.b.id]).toContain('enemy')
  })

  it('invisible なオブジェクトは判定から除外される', () => {
    const scene = new SceneManager()
    scene.add(makeConfig({ id: 'a', x: 0, y: 0, visible: false }))
    scene.add(makeConfig({ id: 'b', x: 2, y: 2 }))

    const engine = new AABBEngine(scene, display)
    const collFn = vi.fn()
    const oobFn = vi.fn()
    engine.events.on('collision', collFn)
    engine.events.on('outofbounds', oobFn)
    engine.check()

    expect(collFn).not.toHaveBeenCalled()
    expect(oobFn).not.toHaveBeenCalled()
  })

  it('境界ちょうどで接しているだけでは collision イベントが発行されない', () => {
    const scene = new SceneManager()
    // a は x: 0..4、b は x: 4..8（接しているが重なっていない）
    scene.add(makeConfig({ id: 'a', x: 0, y: 0 }))
    scene.add(makeConfig({ id: 'b', x: 4, y: 0 }))

    const engine = new AABBEngine(scene, display)
    const fn = vi.fn()
    engine.events.on('collision', fn)
    engine.check()

    expect(fn).not.toHaveBeenCalled()
  })
})
