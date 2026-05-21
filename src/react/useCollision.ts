import { useEffect, useState } from 'react'
import type { CollisionEvent, DisplayConfig } from '../types/index'
import type { SceneManager } from '../core/SceneManager'
import { AABBEngine } from '../collision/AABBEngine'
import { PixelEngine } from '../collision/PixelEngine'

interface UseCollisionOptions {
  mode?: 'aabb' | 'pixel'
  pairs?: [string, string][]
  display: DisplayConfig
}

export function useCollision(scene: SceneManager, options: UseCollisionOptions) {
  const [lastEvent, setLastEvent] = useState<CollisionEvent | null>(null)
  const { mode = 'aabb', pairs, display } = options

  useEffect(() => {
    const engine =
      mode === 'pixel'
        ? new PixelEngine(scene, display, { pairs })
        : new AABBEngine(scene, display, { pairs })

    const unsubCollision = engine.events.on('collision', setLastEvent)
    const unsubOutOfBounds = engine.events.on('outofbounds', setLastEvent)
    const unsubTick = scene.events.on('tick', () => engine.check())

    return () => {
      unsubCollision()
      unsubOutOfBounds()
      unsubTick()
    }
  }, [scene, mode, pairs, display])

  return { lastEvent }
}
