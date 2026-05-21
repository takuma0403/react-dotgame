import { useEffect, useRef, useState, useCallback } from 'react'
import type { SceneObject, SceneObjectConfig } from '../types/index'
import { SceneManager } from '../core/SceneManager'
import { GameLoop } from '../core/GameLoop'

export function useGameLoop(fps = 60) {
  const sceneRef = useRef<SceneManager>(new SceneManager())
  const loopRef = useRef<GameLoop | null>(null)
  const [objects, setObjects] = useState<SceneObject[]>([])

  useEffect(() => {
    const scene = sceneRef.current
    loopRef.current = new GameLoop(fps, (dt) => {
      scene.update(dt)
    })
    loopRef.current.start()
    return () => {
      loopRef.current?.stop()
    }
  }, [fps])

  const addObject = useCallback((config: SceneObjectConfig): SceneObject => {
    const obj = sceneRef.current.add(config)
    setObjects(sceneRef.current.getAll())
    return obj
  }, [])

  const removeObject = useCallback((id: string): void => {
    sceneRef.current.remove(id)
    setObjects(sceneRef.current.getAll())
  }, [])

  return {
    objects,
    addObject,
    removeObject,
    scene: sceneRef.current,
  }
}
