import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useCollision } from '../../src/react/useCollision'
import { SceneManager } from '../../src/core/SceneManager'
import { AABBEngine } from '../../src/collision/AABBEngine'
import { PixelEngine } from '../../src/collision/PixelEngine'
import type { Sprite, DisplayConfig } from '../../src/types/index'

const display: DisplayConfig = { width: 20, height: 20, dotSize: 4 }

const makeSprite = (): Sprite => ({
  width: 2,
  height: 2,
  frameRate: 12,
  frames: [{ index: 0, pixels: Object.freeze([[0, 0, '#fff'], [1, 1, '#fff']]) as Sprite['frames'][number]['pixels'] }],
})

describe('useCollision', () => {
  let scene: SceneManager

  beforeEach(() => {
    scene = new SceneManager()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('初期状態で lastEvent が null', () => {
    const { result } = renderHook(() =>
      useCollision(scene, { display })
    )
    expect(result.current.lastEvent).toBeNull()
  })

  it('mode=aabb で AABBEngine が使われる', () => {
    const spy = vi.spyOn(AABBEngine.prototype, 'check')
    renderHook(() => useCollision(scene, { mode: 'aabb', display }))

    act(() => {
      scene.update(0.016)
    })

    expect(spy).toHaveBeenCalled()
  })

  it('mode=pixel で PixelEngine が使われる', () => {
    const spy = vi.spyOn(PixelEngine.prototype, 'check')
    renderHook(() => useCollision(scene, { mode: 'pixel', display }))

    act(() => {
      scene.update(0.016)
    })

    expect(spy).toHaveBeenCalled()
  })

  it('mode 省略時は aabb がデフォルト', () => {
    const spy = vi.spyOn(AABBEngine.prototype, 'check')
    renderHook(() => useCollision(scene, { display }))

    act(() => {
      scene.update(0.016)
    })

    expect(spy).toHaveBeenCalled()
  })

  it('衝突イベントで lastEvent が更新される', () => {
    const objA = scene.add({ sprite: makeSprite(), x: 0, y: 0 })
    const objB = scene.add({ sprite: makeSprite(), x: 0, y: 0 }) // 同じ座標で衝突

    const { result } = renderHook(() =>
      useCollision(scene, {
        mode: 'aabb',
        display,
        pairs: [[objA.id, objB.id]],
      })
    )

    act(() => {
      scene.update(0.016)
    })

    expect(result.current.lastEvent).not.toBeNull()
    expect(result.current.lastEvent?.type).toBe('collision')
  })

  it('outofbounds イベントで lastEvent が更新される', () => {
    scene.add({ sprite: makeSprite(), x: 100, y: 100 }) // 範囲外

    const { result } = renderHook(() =>
      useCollision(scene, { mode: 'aabb', display })
    )

    act(() => {
      scene.update(0.016)
    })

    expect(result.current.lastEvent).not.toBeNull()
    expect(result.current.lastEvent?.type).toBe('outofbounds')
  })

  it('unmount 時にイベント購読が解除される', () => {
    const offSpy = vi.spyOn(scene.events, 'off')
    const { unmount } = renderHook(() =>
      useCollision(scene, { display })
    )
    unmount()
    expect(offSpy).toHaveBeenCalled()
  })
})
