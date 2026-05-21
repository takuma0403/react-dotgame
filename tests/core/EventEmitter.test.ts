import { describe, it, expect, vi } from 'vitest'
import { EventEmitter } from '../../src/core/EventEmitter'

type TestEvents = {
  hit: (payload: { damage: number }) => void
  die: () => void
}

describe('EventEmitter', () => {
  it('emit でリスナーが呼ばれる', () => {
    const ee = new EventEmitter<TestEvents>()
    const fn = vi.fn()
    ee.on('hit', fn)
    ee.emit('hit', { damage: 10 })
    expect(fn).toHaveBeenCalledWith({ damage: 10 })
  })

  it('複数リスナーが全て呼ばれる', () => {
    const ee = new EventEmitter<TestEvents>()
    const fn1 = vi.fn()
    const fn2 = vi.fn()
    ee.on('hit', fn1)
    ee.on('hit', fn2)
    ee.emit('hit', { damage: 5 })
    expect(fn1).toHaveBeenCalledOnce()
    expect(fn2).toHaveBeenCalledOnce()
  })

  it('off でリスナーが解除される', () => {
    const ee = new EventEmitter<TestEvents>()
    const fn = vi.fn()
    ee.on('hit', fn)
    ee.off('hit', fn)
    ee.emit('hit', { damage: 10 })
    expect(fn).not.toHaveBeenCalled()
  })

  it('on の戻り値で unsubscribe できる', () => {
    const ee = new EventEmitter<TestEvents>()
    const fn = vi.fn()
    const unsub = ee.on('hit', fn)
    unsub()
    ee.emit('hit', { damage: 10 })
    expect(fn).not.toHaveBeenCalled()
  })

  it('登録していないイベントを emit しても例外が出ない', () => {
    const ee = new EventEmitter<TestEvents>()
    expect(() => ee.emit('die')).not.toThrow()
  })

  it('clear で全リスナーが解除される', () => {
    const ee = new EventEmitter<TestEvents>()
    const fn = vi.fn()
    ee.on('hit', fn)
    ee.clear()
    ee.emit('hit', { damage: 10 })
    expect(fn).not.toHaveBeenCalled()
  })
})
