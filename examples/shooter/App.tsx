import { useEffect, useCallback, useRef } from 'react'
import { DotDisplay, useGameLoop, useCollision, useSprite } from 'react-dotgame'
import type { SpriteJSON } from 'react-dotgame'

const DISPLAY = { width: 80, height: 120, dotSize: 5 }
const PLAYER_SPEED = 30
const BULLET_SPEED = -60
const MAX_BULLETS = 3
const ENEMY_COUNT = 3

const playerJSON: SpriteJSON = {
  width: 7,
  height: 6,
  frames: [{
    pixels: [
      [3, 0, '#00ffff'],
      [2, 1, '#ffffff'], [3, 1, '#00ffff'], [4, 1, '#ffffff'],
      [1, 2, '#ffffff'], [2, 2, '#ffffff'], [3, 2, '#00ffff'], [4, 2, '#ffffff'], [5, 2, '#ffffff'],
      [0, 3, '#88aaff'], [1, 3, '#ffffff'], [2, 3, '#ffffff'], [3, 3, '#ffff00'], [4, 3, '#ffffff'], [5, 3, '#ffffff'], [6, 3, '#88aaff'],
      [2, 4, '#ff4400'], [4, 4, '#ff4400'],
      [2, 5, '#ff2200'], [4, 5, '#ff2200'],
    ],
  }],
  frameRate: 1,
}

const bulletJSON: SpriteJSON = {
  width: 3,
  height: 5,
  frames: [{
    pixels: [
      [1, 0, '#ffff00'],
      [1, 1, '#ffff00'],
      [0, 2, '#ffffff'], [1, 2, '#ffff00'], [2, 2, '#ffffff'],
      [1, 3, '#ffaa00'],
      [1, 4, '#ff6600'],
    ],
  }],
  frameRate: 1,
}

const enemyJSON: SpriteJSON = {
  width: 8,
  height: 5,
  frames: [{
    pixels: [
      [2, 0, '#ff0088'], [3, 0, '#ff0088'], [4, 0, '#ff0088'], [5, 0, '#ff0088'],
      [1, 1, '#ff44aa'], [2, 1, '#ffaaff'], [3, 1, '#ffaaff'], [4, 1, '#ffaaff'], [5, 1, '#ffaaff'], [6, 1, '#ff44aa'],
      [0, 2, '#ff0088'], [1, 2, '#ffaaff'], [2, 2, '#ffffff'], [3, 2, '#ff0088'], [4, 2, '#ff0088'], [5, 2, '#ffffff'], [6, 2, '#ffaaff'], [7, 2, '#ff0088'],
      [0, 3, '#ff0088'], [2, 3, '#ff0088'], [5, 3, '#ff0088'], [7, 3, '#ff0088'],
      [1, 4, '#ff44aa'], [6, 4, '#ff44aa'],
    ],
  }],
  frameRate: 1,
}

export function App() {
  const { objects, addObject, removeObject, scene } = useGameLoop(60)
  const playerSprite = useSprite(playerJSON)
  const bulletSprite = useSprite(bulletJSON)
  const enemySprite  = useSprite(enemyJSON)

  const keysRef = useRef<Set<string>>(new Set())
  const bulletCountRef = useRef(0)
  const activeBulletIds = useRef<Set<string>>(new Set())

  const { lastEvent } = useCollision(scene, {
    mode: 'aabb',
    display: DISPLAY,
  })

  useEffect(() => {
    addObject({
      id: 'player',
      x: DISPLAY.width / 2 - 3,
      y: DISPLAY.height - 12,
      vx: 0,
      vy: 0,
      sprite: playerSprite,
      z: 10,
    })
    const startVx = [15, -15, 15]
    for (let i = 0; i < ENEMY_COUNT; i++) {
      addObject({
        id: `enemy-${i}`,
        x: 4 + i * 32,
        y: 10,
        vx: startVx[i],
        vy: 0,
        sprite: enemySprite,
        z: 5,
      })
    }
  }, [])

  useEffect(() => {
    const unsub = scene.events.on('tick', () => {
      const player = scene.get('player')
      if (player) {
        let vx = 0
        if (keysRef.current.has('ArrowLeft'))  vx = -PLAYER_SPEED
        if (keysRef.current.has('ArrowRight')) vx = PLAYER_SPEED
        player.vx = vx
        player.x = Math.max(0, Math.min(DISPLAY.width - player.sprite.width, player.x))
      }

      for (let i = 0; i < ENEMY_COUNT; i++) {
        const enemy = scene.get(`enemy-${i}`)
        if (!enemy) continue
        if (enemy.x <= 0 || enemy.x + enemy.sprite.width >= DISPLAY.width) {
          enemy.vx *= -1
          enemy.x = Math.max(0, Math.min(DISPLAY.width - enemy.sprite.width, enemy.x))
        }
      }
    })
    return unsub
  }, [scene])

  useEffect(() => {
    if (!lastEvent) return
    if (lastEvent.type === 'outofbounds') {
      const id = lastEvent.a.id
      if (activeBulletIds.current.has(id)) {
        activeBulletIds.current.delete(id)
        removeObject(id)
      }
    }
    if (lastEvent.type === 'collision') {
      const { a, b } = lastEvent
      const bulletId = activeBulletIds.current.has(a.id) ? a.id
                     : b && activeBulletIds.current.has(b.id) ? b.id
                     : null
      const enemyId = a.id.startsWith('enemy-') ? a.id
                    : b?.id.startsWith('enemy-') ? b.id
                    : null
      if (bulletId && enemyId) {
        activeBulletIds.current.delete(bulletId)
        removeObject(bulletId)
        removeObject(enemyId)
      }
    }
  }, [lastEvent])

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    keysRef.current.add(e.code)
    if (e.code === 'Space') {
      e.preventDefault()
      if (activeBulletIds.current.size >= MAX_BULLETS) return
      const player = scene.get('player')
      if (!player) return
      const id = `bullet-${bulletCountRef.current++}`
      activeBulletIds.current.add(id)
      addObject({
        id,
        x: player.x + Math.floor(player.sprite.width / 2) - 1,
        y: player.y - 5,
        vx: 0,
        vy: BULLET_SPEED,
        sprite: bulletSprite,
        z: 8,
      })
    }
  }, [scene, addObject, bulletSprite])

  const handleKeyUp = useCallback((e: KeyboardEvent) => {
    keysRef.current.delete(e.code)
  }, [])

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
    }
  }, [handleKeyDown, handleKeyUp])

  return (
    <div style={{ textAlign: 'center' }}>
      <h2 style={{ color: '#fff', fontFamily: 'monospace' }}>
        shooter — 矢印:移動 / Space:発射
      </h2>
      <DotDisplay
        width={DISPLAY.width}
        height={DISPLAY.height}
        dotSize={DISPLAY.dotSize}
        bgColor="#000011"
        objects={objects}
        style={{ display: 'block', margin: '0 auto', border: '2px solid #333' }}
      />
    </div>
  )
}
