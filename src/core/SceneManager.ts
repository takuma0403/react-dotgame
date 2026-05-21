import type { SceneObject, SceneObjectConfig, GameLoopEvents } from '../types/index'
import { EventEmitter } from './EventEmitter'
import { advanceFrame } from '../sprite/Animator'

export class SceneManager {
  readonly events = new EventEmitter<GameLoopEvents>()
  private objects = new Map<string, SceneObject>()
  private elapsedMap = new Map<string, number>()

  add(config: SceneObjectConfig): SceneObject {
    const id = config.id ?? crypto.randomUUID()
    const obj: SceneObject = {
      id,
      x: config.x ?? 0,
      y: config.y ?? 0,
      vx: config.vx ?? 0,
      vy: config.vy ?? 0,
      sprite: config.sprite,
      visible: config.visible ?? true,
      z: config.z ?? 0,
      currentFrame: 0,
    }
    this.objects.set(id, obj)
    this.elapsedMap.set(id, 0)
    return obj
  }

  remove(id: string): void {
    this.objects.delete(id)
    this.elapsedMap.delete(id)
  }

  get(id: string): SceneObject | undefined {
    return this.objects.get(id)
  }

  getAll(): SceneObject[] {
    return Array.from(this.objects.values())
  }

  update(dt: number): void {
    for (const obj of this.objects.values()) {
      obj.x += obj.vx * dt
      obj.y += obj.vy * dt

      const elapsed = this.elapsedMap.get(obj.id) ?? 0
      const result = advanceFrame(obj.sprite, obj.currentFrame, elapsed, dt)
      obj.currentFrame = result.frame
      this.elapsedMap.set(obj.id, result.elapsed)
    }
    this.events.emit('tick', dt)
  }

  clear(): void {
    this.objects.clear()
    this.elapsedMap.clear()
  }
}
