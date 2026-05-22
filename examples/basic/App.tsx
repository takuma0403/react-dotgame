import { useEffect } from 'react'
import { DotDisplay, useGameLoop, useSprite } from 'react-dotgame'
import type { SpriteJSON } from 'react-dotgame'

const DISPLAY = { width: 64, height: 48, dotSize: 6 }

const characterJSON: SpriteJSON = {
  width: 8,
  height: 8,
  frames: [
    {
      pixels: [
        [3, 0, '#ffcc88'], [4, 0, '#ffcc88'],
        [3, 1, '#ffcc88'], [4, 1, '#ffcc88'],
        [2, 2, '#4488ff'], [3, 2, '#4488ff'], [4, 2, '#4488ff'], [5, 2, '#4488ff'],
        [3, 3, '#4488ff'], [4, 3, '#4488ff'],
        [2, 3, '#ffcc88'], [5, 3, '#ffcc88'],
        [3, 4, '#334499'], [4, 4, '#334499'],
        [3, 5, '#334499'], [4, 5, '#334499'],
        [2, 6, '#334499'], [5, 6, '#334499'],
        [2, 7, '#2233aa'], [5, 7, '#2233aa'],
      ],
    },
  ],
  frameRate: 1,
}

export function App() {
  const { objects, addObject } = useGameLoop(60)
  const characterSprite = useSprite(characterJSON)

  useEffect(() => {
    addObject({
      id: 'character',
      x: 28,
      y: 20,
      vx: 0,
      vy: 0,
      sprite: characterSprite,
    })
  }, [])

  return (
    <div>
      <h2 style={{ color: '#fff', fontFamily: 'monospace', textAlign: 'center' }}>
        basic — 静止スプライト
      </h2>
      <DotDisplay
        width={DISPLAY.width}
        height={DISPLAY.height}
        dotSize={DISPLAY.dotSize}
        bgColor="#111122"
        objects={objects}
        style={{ display: 'block', margin: '0 auto', border: '2px solid #444' }}
      />
    </div>
  )
}
