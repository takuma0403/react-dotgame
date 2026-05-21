import { describe, it, expect } from 'vitest'
import { advanceFrame } from '../../src/sprite/Animator'
import type { Sprite } from '../../src/types/index'

const makeSprite = (frameCount: number, frameRate = 10): Sprite => ({
  width: 1,
  height: 1,
  frameRate,
  frames: Array.from({ length: frameCount }, (_, i) => ({
    index: i,
    pixels: Object.freeze([]) as Sprite['frames'][number]['pixels'],
  })),
})

describe('advanceFrame', () => {
  it('フレーム数が1のとき常に0を返す', () => {
    const sprite = makeSprite(1)
    const result = advanceFrame(sprite, 0, 0, 1)
    expect(result.frame).toBe(0)
    expect(result.elapsed).toBe(0)
  })

  it('経過時間がフレーム期間未満のときフレームが進まない', () => {
    const sprite = makeSprite(4, 10) // 1フレーム = 0.1秒
    const result = advanceFrame(sprite, 0, 0, 0.05)
    expect(result.frame).toBe(0)
    expect(result.elapsed).toBeCloseTo(0.05)
  })

  it('経過時間がフレーム期間を超えたときフレームが進む', () => {
    const sprite = makeSprite(4, 10) // 1フレーム = 0.1秒
    const result = advanceFrame(sprite, 0, 0, 0.15)
    expect(result.frame).toBe(1)
    expect(result.elapsed).toBeCloseTo(0.05)
  })

  it('フレームがループする', () => {
    const sprite = makeSprite(2, 10) // 1フレーム = 0.1秒
    const result = advanceFrame(sprite, 1, 0, 0.15)
    expect(result.frame).toBe(0)
  })

  it('複数フレーム分の dt を正しく処理する', () => {
    const sprite = makeSprite(4, 10) // 1フレーム = 0.1秒
    const result = advanceFrame(sprite, 0, 0, 0.25)
    expect(result.frame).toBe(2)
    expect(result.elapsed).toBeCloseTo(0.05)
  })

  it('elapsed を引き継いでフレームが進む', () => {
    const sprite = makeSprite(4, 10)
    const r1 = advanceFrame(sprite, 0, 0, 0.08)
    expect(r1.frame).toBe(0)
    const r2 = advanceFrame(sprite, r1.frame, r1.elapsed, 0.05)
    expect(r2.frame).toBe(1)
  })
})
