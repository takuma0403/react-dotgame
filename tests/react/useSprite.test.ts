import { describe, it, expect } from 'vitest'
import { renderHook } from '@testing-library/react'
import { useSprite } from '../../src/react/useSprite'
import type { SpriteJSON } from '../../src/types/index'

const validJSON: SpriteJSON = {
  width: 2,
  height: 2,
  frames: [{ pixels: [[0, 0, '#fff']] }],
  frameRate: 8,
}

describe('useSprite', () => {
  it('有効な SpriteJSON から Sprite を返す', () => {
    const { result } = renderHook(() => useSprite(validJSON))
    expect(result.current.width).toBe(2)
    expect(result.current.height).toBe(2)
    expect(result.current.frameRate).toBe(8)
    expect(result.current.frames).toHaveLength(1)
  })

  it('json が変わらない場合は同じインスタンスを返す（メモ化）', () => {
    const { result, rerender } = renderHook(() => useSprite(validJSON))
    const first = result.current
    rerender()
    expect(result.current).toBe(first)
  })

  it('不正な SpriteJSON でエラーをスローする', () => {
    const invalidJSON: SpriteJSON = { width: 2, height: 2, frames: [] }
    expect(() => renderHook(() => useSprite(invalidJSON))).toThrow()
  })
})
