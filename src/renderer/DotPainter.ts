import type { SceneObject } from '../types/index'

export function paintObject(
  ctx: CanvasRenderingContext2D,
  obj: SceneObject,
  dotSize: number,
): void {
  if (!obj.visible) return

  const frame = obj.sprite.frames[obj.currentFrame]
  if (!frame) return

  for (const [px, py, color] of frame.pixels) {
    ctx.fillStyle = color
    ctx.fillRect(
      Math.floor((obj.x + px) * dotSize),
      Math.floor((obj.y + py) * dotSize),
      dotSize,
      dotSize,
    )
  }
}
