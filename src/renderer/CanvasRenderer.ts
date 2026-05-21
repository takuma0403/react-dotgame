import type { SceneObject, DisplayConfig } from '../types/index'
import { paintObject } from './DotPainter'

export class CanvasRenderer {
  private ctx: CanvasRenderingContext2D
  private config: DisplayConfig

  constructor(canvas: HTMLCanvasElement, config: DisplayConfig) {
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas 2D context を取得できませんでした')
    ctx.imageSmoothingEnabled = false
    this.ctx = ctx
    this.config = config
  }

  clear(): void {
    const { width, height, dotSize, bgColor = '#000000' } = this.config
    this.ctx.fillStyle = bgColor
    this.ctx.fillRect(0, 0, width * dotSize, height * dotSize)
  }

  render(objects: SceneObject[]): void {
    this.clear()
    const sorted = [...objects].sort((a, b) => a.z - b.z)
    for (const obj of sorted) {
      paintObject(this.ctx, obj, this.config.dotSize)
    }
  }
}
