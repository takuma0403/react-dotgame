import type { Sprite } from '../types/index'

export function advanceFrame(
  sprite: Sprite,
  currentFrame: number,
  elapsed: number,
  dt: number,
): { frame: number; elapsed: number } {
  if (sprite.frames.length <= 1) {
    return { frame: 0, elapsed: 0 }
  }

  const frameDuration = 1 / sprite.frameRate
  let newElapsed = elapsed + dt
  let frame = currentFrame

  while (newElapsed >= frameDuration) {
    newElapsed -= frameDuration
    frame = (frame + 1) % sprite.frames.length
  }

  return { frame, elapsed: newElapsed }
}
