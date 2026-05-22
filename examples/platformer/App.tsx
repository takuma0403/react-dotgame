import { useEffect, useCallback, useRef, useMemo } from 'react'
import { DotDisplay, useGameLoop, useSprite } from 'react-dotgame'
import type { SpriteJSON } from 'react-dotgame'

const DISPLAY = { width: 80, height: 80, dotSize: 6 }
const GRAVITY       = 120
const JUMP_VELOCITY = -60
const MOVE_SPEED    = 25
const FLOOR_Y       = 64
const PLAYER_H      = 8
const PLAYER_W      = 6

const PLATFORMS = [
  { x: 10, y: 52, w: 20 },
  { x: 50, y: 40, w: 24 },
]

const playerJSON: SpriteJSON = {
  width: PLAYER_W,
  height: PLAYER_H,
  frames: [
    {
      pixels: [
        [2, 0, '#ffcc88'], [3, 0, '#ffcc88'],
        [1, 1, '#ffcc88'], [2, 1, '#ffcc88'], [3, 1, '#ffcc88'], [4, 1, '#ffcc88'],
        [1, 2, '#4488ff'], [2, 2, '#4488ff'], [3, 2, '#4488ff'], [4, 2, '#4488ff'],
        [2, 3, '#4488ff'], [3, 3, '#4488ff'],
        [0, 3, '#ffcc88'], [5, 3, '#ffcc88'],
        [1, 4, '#334499'], [2, 4, '#334499'], [3, 4, '#334499'], [4, 4, '#334499'],
        [1, 5, '#334499'], [4, 5, '#334499'],
        [1, 6, '#2233aa'], [4, 6, '#2233aa'],
        [1, 7, '#1122aa'], [4, 7, '#1122aa'],
      ],
    },
    {
      pixels: [
        [2, 0, '#ffcc88'], [3, 0, '#ffcc88'],
        [1, 1, '#ffcc88'], [2, 1, '#ffcc88'], [3, 1, '#ffcc88'], [4, 1, '#ffcc88'],
        [1, 2, '#4488ff'], [2, 2, '#4488ff'], [3, 2, '#4488ff'], [4, 2, '#4488ff'],
        [2, 3, '#4488ff'], [3, 3, '#4488ff'],
        [0, 2, '#ffcc88'], [5, 2, '#ffcc88'],
        [1, 4, '#334499'], [2, 4, '#334499'], [3, 4, '#334499'], [4, 4, '#334499'],
        [1, 5, '#334499'], [4, 5, '#334499'],
        [2, 6, '#2233aa'], [3, 6, '#2233aa'],
      ],
    },
  ],
  frameRate: 4,
}

function makeFloorJSON(w: number, h: number): SpriteJSON {
  const pixels: [number, number, string][] = []
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      pixels.push([x, y, y === 0 ? '#88cc44' : '#664422'])
    }
  }
  return { width: w, height: h, frames: [{ pixels }], frameRate: 1 }
}

export function App() {
  const { objects, addObject, scene } = useGameLoop(60)
  const playerSprite = useSprite(playerJSON)
  const floor1JSON   = useMemo(() => makeFloorJSON(DISPLAY.width, 16), [])
  const plat0JSON    = useMemo(() => makeFloorJSON(PLATFORMS[0].w, 4), [])
  const plat1JSON    = useMemo(() => makeFloorJSON(PLATFORMS[1].w, 4), [])
  const floor1Sprite = useSprite(floor1JSON)
  const plat0Sprite  = useSprite(plat0JSON)
  const plat1Sprite  = useSprite(plat1JSON)

  const keysRef     = useRef<Set<string>>(new Set())
  const groundedRef = useRef(false)

  useEffect(() => {
    addObject({ id: 'floor',  x: 0,               y: FLOOR_Y,         vx: 0, vy: 0, sprite: floor1Sprite, z: 1 })
    addObject({ id: 'plat-0', x: PLATFORMS[0].x,  y: PLATFORMS[0].y,  vx: 0, vy: 0, sprite: plat0Sprite,  z: 1 })
    addObject({ id: 'plat-1', x: PLATFORMS[1].x,  y: PLATFORMS[1].y,  vx: 0, vy: 0, sprite: plat1Sprite,  z: 1 })
    addObject({
      id: 'player',
      x: DISPLAY.width / 2 - PLAYER_W / 2,
      y: FLOOR_Y - PLAYER_H,
      vx: 0,
      vy: 0,
      sprite: playerSprite,
      z: 10,
    })
  }, [])

  useEffect(() => {
    const unsub = scene.events.on('tick', (dt) => {
      const player = scene.get('player')
      if (!player) return

      player.vy += GRAVITY * dt
      player.vy = Math.min(player.vy, 150)

      const footY = player.y + PLAYER_H
      let landed = false

      if (footY >= FLOOR_Y && player.vy >= 0) {
        player.y  = FLOOR_Y - PLAYER_H
        player.vy = 0
        landed = true
      }

      if (!landed) {
        for (const plat of PLATFORMS) {
          const prevFootY    = footY - player.vy * dt
          const inXRange     = player.x + PLAYER_W > plat.x && player.x < plat.x + plat.w
          const crossedFloor = prevFootY <= plat.y && footY >= plat.y
          if (inXRange && crossedFloor && player.vy >= 0) {
            player.y  = plat.y - PLAYER_H
            player.vy = 0
            landed = true
            break
          }
        }
      }

      groundedRef.current = landed

      let vx = 0
      if (keysRef.current.has('ArrowLeft'))  vx = -MOVE_SPEED
      if (keysRef.current.has('ArrowRight')) vx = MOVE_SPEED
      player.vx = vx
      player.x  = Math.max(0, Math.min(DISPLAY.width - PLAYER_W, player.x))
    })
    return unsub
  }, [scene])

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    keysRef.current.add(e.code)
    if ((e.code === 'Space' || e.code === 'ArrowUp') && groundedRef.current) {
      e.preventDefault()
      const player = scene.get('player')
      if (!player) return
      player.vy = JUMP_VELOCITY
      groundedRef.current = false
    }
  }, [scene])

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
        platformer — 矢印:移動 / Space or ↑:ジャンプ
      </h2>
      <DotDisplay
        width={DISPLAY.width}
        height={DISPLAY.height}
        dotSize={DISPLAY.dotSize}
        bgColor="#112233"
        objects={objects}
        style={{ display: 'block', margin: '0 auto', border: '2px solid #445' }}
      />
    </div>
  )
}
