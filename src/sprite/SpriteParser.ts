import type { SpriteJSON, Sprite } from '../types/index'

const DEFAULT_FRAME_RATE = 12

export function parseSpriteJSON(json: SpriteJSON): Sprite {
  if (!json.frames || json.frames.length === 0) {
    throw new Error('SpriteJSON には最低1つのフレームが必要です')
  }

  const frames = json.frames.map((frame, index) => {
    for (const [x, y] of frame.pixels) {
      if (x < 0 || x >= json.width) {
        throw new Error(`フレーム${index}: pixel の x座標 ${x} が範囲外です [0, ${json.width})`)
      }
      if (y < 0 || y >= json.height) {
        throw new Error(`フレーム${index}: pixel の y座標 ${y} が範囲外です [0, ${json.height})`)
      }
    }
    return {
      index,
      pixels: Object.freeze([...frame.pixels]) as Sprite['frames'][number]['pixels'],
    }
  })

  return {
    width: json.width,
    height: json.height,
    frameRate: json.frameRate ?? DEFAULT_FRAME_RATE,
    frames,
  }
}
