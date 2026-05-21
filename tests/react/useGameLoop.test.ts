import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useGameLoop } from '../../src/react/useGameLoop'
import { SceneManager } from '../../src/core/SceneManager'
import type { Sprite } from '../../src/types/index'

const makeSprite = (): Sprite => ({
  width: 2,
  height: 2,
  frameRate: 12,
  frames: [{ index: 0, pixels: Object.freeze([[0, 0, '#fff']]) as Sprite['frames'][number]['pixels'] }],
})

describe('useGameLoop', () => {
  beforeEach(() => {
    vi.spyOn(globalThis, 'requestAnimationFrame').mockImplementation((cb) => {
      setTimeout(() => cb(performance.now()), 16)
      return 1
    })
    vi.spyOn(globalThis, 'cancelAnimationFrame').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('scene が SceneManager インスタンスを返す', () => {
    const { result } = renderHook(() => useGameLoop())
    expect(result.current.scene).toBeInstanceOf(SceneManager)
  })

  it('初期状態で objects が空配列', () => {
    const { result } = renderHook(() => useGameLoop())
    expect(result.current.objects).toEqual([])
  })

  it('addObject でオブジェクトが追加される', () => {
    const { result } = renderHook(() => useGameLoop())

    act(() => {
      result.current.addObject({ sprite: makeSprite(), x: 5, y: 10 })
    })

    expect(result.current.objects).toHaveLength(1)
    expect(result.current.objects[0].x).toBe(5)
    expect(result.current.objects[0].y).toBe(10)
  })

  it('addObject が SceneObject を返す', () => {
    const { result } = renderHook(() => useGameLoop())
    let obj: ReturnType<typeof result.current.addObject>

    act(() => {
      obj = result.current.addObject({ sprite: makeSprite() })
    })

    expect(obj!.id).toBeDefined()
    expect(obj!.sprite).toBeDefined()
  })

  it('removeObject でオブジェクトが削除される', () => {
    const { result } = renderHook(() => useGameLoop())
    let id: string

    act(() => {
      const obj = result.current.addObject({ sprite: makeSprite() })
      id = obj.id
    })

    act(() => {
      result.current.removeObject(id)
    })

    expect(result.current.objects).toHaveLength(0)
  })

  it('複数のオブジェクトを追加できる', () => {
    const { result } = renderHook(() => useGameLoop())

    act(() => {
      result.current.addObject({ sprite: makeSprite() })
      result.current.addObject({ sprite: makeSprite() })
      result.current.addObject({ sprite: makeSprite() })
    })

    expect(result.current.objects).toHaveLength(3)
  })

  it('unmount 時に GameLoop が停止する', () => {
    const cancelSpy = vi.spyOn(globalThis, 'cancelAnimationFrame')
    const { unmount } = renderHook(() => useGameLoop())
    unmount()
    expect(cancelSpy).toHaveBeenCalled()
  })
})
