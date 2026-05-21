import { describe, it, expect } from 'vitest'
import { parseSpriteJSON } from '../../src/sprite/SpriteParser'
import type { SpriteJSON } from '../../src/types/index'

const singleFrameJSON: SpriteJSON = {
  width: 3,
  height: 3,
  frames: [
    { pixels: [[0, 0, '#fff'], [1, 1, '#000'], [2, 2, '#f00']] },
  ],
}

describe('parseSpriteJSON', () => {
  it('SpriteJSON を Sprite に変換できる', () => {
    const sprite = parseSpriteJSON(singleFrameJSON)
    expect(sprite.width).toBe(3)
    expect(sprite.height).toBe(3)
    expect(sprite.frames).toHaveLength(1)
    expect(sprite.frames[0].index).toBe(0)
    expect(sprite.frames[0].pixels).toEqual([[0, 0, '#fff'], [1, 1, '#000'], [2, 2, '#f00']])
  })

  it('frameRate が省略された場合デフォルト 12 になる', () => {
    const sprite = parseSpriteJSON(singleFrameJSON)
    expect(sprite.frameRate).toBe(12)
  })

  it('frameRate が指定された場合その値になる', () => {
    const sprite = parseSpriteJSON({ ...singleFrameJSON, frameRate: 24 })
    expect(sprite.frameRate).toBe(24)
  })

  it('複数フレームを正しく変換できる', () => {
    const json: SpriteJSON = {
      width: 2,
      height: 2,
      frames: [
        { pixels: [[0, 0, '#fff']] },
        { pixels: [[1, 1, '#000']] },
      ],
    }
    const sprite = parseSpriteJSON(json)
    expect(sprite.frames).toHaveLength(2)
    expect(sprite.frames[0].index).toBe(0)
    expect(sprite.frames[1].index).toBe(1)
  })

  it('frames が空の場合エラーを投げる', () => {
    expect(() => parseSpriteJSON({ width: 3, height: 3, frames: [] })).toThrow()
  })

  it('pixel の x が範囲外でエラーを投げる', () => {
    const json: SpriteJSON = {
      width: 3,
      height: 3,
      frames: [{ pixels: [[3, 0, '#fff']] }],
    }
    expect(() => parseSpriteJSON(json)).toThrow(/x座標/)
  })

  it('pixel の y が範囲外でエラーを投げる', () => {
    const json: SpriteJSON = {
      width: 3,
      height: 3,
      frames: [{ pixels: [[0, 3, '#fff']] }],
    }
    expect(() => parseSpriteJSON(json)).toThrow(/y座標/)
  })

  it('pixel の x が負の値でエラーを投げる', () => {
    const json: SpriteJSON = {
      width: 3,
      height: 3,
      frames: [{ pixels: [[-1, 0, '#fff']] }],
    }
    expect(() => parseSpriteJSON(json)).toThrow(/x座標/)
  })
})
