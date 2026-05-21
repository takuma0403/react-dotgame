export class GameLoop {
  private rafId: number | null = null
  private lastTime: number | null = null
  private readonly maxDelta: number

  get running(): boolean {
    return this.rafId !== null
  }

  constructor(
    private readonly fps: number,
    private readonly onTick: (dt: number) => void,
  ) {
    this.maxDelta = (1 / fps) * 3
  }

  start(): void {
    if (this.running) return
    this.lastTime = null
    const loop = (timestamp: number) => {
      if (this.lastTime !== null) {
        const raw = (timestamp - this.lastTime) / 1000
        const dt = Math.min(raw, this.maxDelta)
        this.onTick(dt)
      }
      this.lastTime = timestamp
      this.rafId = requestAnimationFrame(loop)
    }
    this.rafId = requestAnimationFrame(loop)
  }

  stop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId)
      this.rafId = null
    }
    this.lastTime = null
  }
}
