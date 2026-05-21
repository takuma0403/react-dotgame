import type { CollisionEvents, DisplayConfig, SceneObject } from '../types/index'
import type { SceneManager } from '../core/SceneManager'
import { EventEmitter } from '../core/EventEmitter'

export class AABBEngine {
  readonly events = new EventEmitter<CollisionEvents>()

  constructor(
    private scene: SceneManager,
    private display: DisplayConfig,
    private options?: { pairs?: [string, string][] }
  ) {}

  check(): void {
    const objects = this.scene.getAll().filter((o) => o.visible)

    for (const obj of objects) {
      if (this.isOutOfBounds(obj)) {
        this.events.emit('outofbounds', { type: 'outofbounds', a: obj, timestamp: Date.now() })
      }
    }

    for (const [a, b] of this.buildPairs(objects)) {
      if (overlapsAABB(a, b)) {
        this.events.emit('collision', { type: 'collision', a, b, timestamp: Date.now() })
      }
    }
  }

  private isOutOfBounds(obj: SceneObject): boolean {
    return (
      obj.x + obj.sprite.width <= 0 ||
      obj.x >= this.display.width ||
      obj.y + obj.sprite.height <= 0 ||
      obj.y >= this.display.height
    )
  }

  private buildPairs(objects: SceneObject[]): [SceneObject, SceneObject][] {
    if (this.options?.pairs) {
      return this.options.pairs.flatMap(([idA, idB]) => {
        const a = this.scene.get(idA)
        const b = this.scene.get(idB)
        return a && b ? [[a, b] as [SceneObject, SceneObject]] : []
      })
    }
    const result: [SceneObject, SceneObject][] = []
    for (let i = 0; i < objects.length; i++) {
      for (let j = i + 1; j < objects.length; j++) {
        result.push([objects[i], objects[j]])
      }
    }
    return result
  }
}

function overlapsAABB(a: SceneObject, b: SceneObject): boolean {
  return (
    a.x < b.x + b.sprite.width &&
    a.x + a.sprite.width > b.x &&
    a.y < b.y + b.sprite.height &&
    a.y + a.sprite.height > b.y
  )
}
