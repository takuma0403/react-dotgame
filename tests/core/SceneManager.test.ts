import { describe, it, expect, vi } from 'vitest'
import { SceneManager } from '../../src/core/SceneManager'
import type { Sprite, SceneObjectConfig } from '../../src/types/index'

const makeSprite = (frameCount = 1, frameRate = 10): Sprite => ({
  width: 2,
  height: 2,
  frameRate,
  frames: Array.from({ length: frameCount }, (_, i) => ({
    index: i,
    pixels: Object.freeze([]) as Sprite['frames'][number]['pixels'],
  })),
})

const makeConfig = (overrides: Partial<SceneObjectConfig> = {}): SceneObjectConfig => ({
  sprite: makeSprite(),
  ...overrides,
})

describe('SceneManager', () => {
  it('add でオブジェクトを追加できる', () => {
    const sm = new SceneManager()
    const obj = sm.add(makeConfig({ x: 5, y: 10 }))
    expect(obj.x).toBe(5)
    expect(obj.y).toBe(10)
    expect(obj.id).toBeTruthy()
  })

  it('add で id を指定できる', () => {
    const sm = new SceneManager()
    const obj = sm.add(makeConfig({ id: 'player' }))
    expect(obj.id).toBe('player')
  })

  it('id 省略時は自動生成される', () => {
    const sm = new SceneManager()
    const obj = sm.add(makeConfig())
    expect(typeof obj.id).toBe('string')
    expect(obj.id.length).toBeGreaterThan(0)
  })

  it('get でオブジェクトを取得できる', () => {
    const sm = new SceneManager()
    sm.add(makeConfig({ id: 'enemy' }))
    expect(sm.get('enemy')).toBeDefined()
    expect(sm.get('enemy')!.id).toBe('enemy')
  })

  it('get で存在しない id は undefined を返す', () => {
    const sm = new SceneManager()
    expect(sm.get('nonexistent')).toBeUndefined()
  })

  it('getAll で全オブジェクトを取得できる', () => {
    const sm = new SceneManager()
    sm.add(makeConfig({ id: 'a' }))
    sm.add(makeConfig({ id: 'b' }))
    expect(sm.getAll()).toHaveLength(2)
  })

  it('remove でオブジェクトを削除できる', () => {
    const sm = new SceneManager()
    sm.add(makeConfig({ id: 'target' }))
    sm.remove('target')
    expect(sm.get('target')).toBeUndefined()
  })

  it('update で位置が更新される', () => {
    const sm = new SceneManager()
    const obj = sm.add(makeConfig({ x: 0, y: 0, vx: 10, vy: -5 }))
    sm.update(0.1)
    expect(obj.x).toBeCloseTo(1)
    expect(obj.y).toBeCloseTo(-0.5)
  })

  it('update で tick イベントが発行される', () => {
    const sm = new SceneManager()
    const fn = vi.fn()
    sm.events.on('tick', fn)
    sm.update(0.016)
    expect(fn).toHaveBeenCalledWith(0.016)
  })

  it('update でフレームが進む（マルチフレームスプライト）', () => {
    const sm = new SceneManager()
    const obj = sm.add(makeConfig({ sprite: makeSprite(4, 10) })) // 1フレーム=0.1秒
    expect(obj.currentFrame).toBe(0)
    sm.update(0.15)
    expect(obj.currentFrame).toBe(1)
  })

  it('clear で全オブジェクトが削除される', () => {
    const sm = new SceneManager()
    sm.add(makeConfig({ id: 'a' }))
    sm.add(makeConfig({ id: 'b' }))
    sm.clear()
    expect(sm.getAll()).toHaveLength(0)
  })
})
