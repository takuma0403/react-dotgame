# react-dotgame

[![npm version](https://img.shields.io/npm/v/react-dotgame)](https://www.npmjs.com/package/react-dotgame)
[![license](https://img.shields.io/npm/l/react-dotgame)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-blue)](https://www.typescriptlang.org/)

> React component library for pixel-art games — no image files, pure JSON sprites.

Draw game sprites by defining dot coordinates and colors as JSON data. Inspired by pygame's game-loop model, brought to React and the Canvas API.

**[日本語ドキュメント](docs/ja/README.md)**

---

## Features

- **No image files** — sprites are defined as `[x, y, color]` tuples in JSON
- **React hooks + Canvas** — direct Canvas 2D drawing, no `setState` in the game loop
- **Game loop** — fixed-FPS update loop with delta-time via `useGameLoop`
- **Collision detection** — AABB (fast) and pixel-perfect modes via `useCollision`
- **Multi-frame animation** — declare multiple frames and a `frameRate`, the engine handles playback
- **TypeScript strict** — full types exported, no `any`

---

## Installation

```bash
npm install react-dotgame
```

**Peer dependencies:** React ≥ 18

---

## Quick Start

```tsx
import { useEffect } from 'react'
import { DotDisplay, useGameLoop, useSprite } from 'react-dotgame'
import type { SpriteJSON } from 'react-dotgame'

const playerJSON: SpriteJSON = {
  width: 8,
  height: 8,
  frames: [
    {
      pixels: [
        [3, 0, '#ffcc88'], [4, 0, '#ffcc88'],
        [3, 1, '#ffcc88'], [4, 1, '#ffcc88'],
        [2, 2, '#4488ff'], [3, 2, '#4488ff'], [4, 2, '#4488ff'], [5, 2, '#4488ff'],
        [3, 3, '#4488ff'], [4, 3, '#4488ff'],
        [2, 4, '#cc4422'], [3, 4, '#cc4422'], [4, 4, '#cc4422'], [5, 4, '#cc4422'],
        [2, 5, '#ffcc88'], [5, 5, '#ffcc88'],
        [2, 6, '#ffcc88'], [5, 6, '#ffcc88'],
      ],
    },
  ],
}

export function App() {
  const { objects, addObject } = useGameLoop(60)
  const playerSprite = useSprite(playerJSON)

  useEffect(() => {
    addObject({ id: 'player', x: 28, y: 20, sprite: playerSprite })
  }, [addObject, playerSprite])

  return (
    <DotDisplay
      width={64}
      height={48}
      dotSize={6}
      bgColor="#111111"
      objects={objects}
    />
  )
}
```

The canvas renders at `64 × 6 = 384px` wide and `48 × 6 = 288px` tall. Each dot is 6 × 6 pixels.

---

## SpriteJSON Format

Sprites are defined as sparse lists of colored dots. Transparent dots are simply omitted.

```ts
interface SpriteJSON {
  width: number            // sprite width in dots
  height: number           // sprite height in dots
  frames: SpriteFrameJSON[]
  frameRate?: number       // frames per second (default: 1)
}

interface SpriteFrameJSON {
  pixels: [x: number, y: number, color: string][]
}
```

**Single frame (static sprite):**

```ts
const coin: SpriteJSON = {
  width: 4,
  height: 4,
  frames: [
    {
      pixels: [
        [1, 0, '#ffdd00'], [2, 0, '#ffdd00'],
        [0, 1, '#ffdd00'], [3, 1, '#ffdd00'],
        [0, 2, '#ffdd00'], [3, 2, '#ffdd00'],
        [1, 3, '#ffdd00'], [2, 3, '#ffdd00'],
      ],
    },
  ],
}
```

**Multi-frame (animated sprite):**

```ts
const flame: SpriteJSON = {
  width: 4,
  height: 6,
  frameRate: 8,   // 8 FPS animation
  frames: [
    { pixels: [[1, 0, '#ff8800'], [2, 0, '#ff8800'], /* ... */] },
    { pixels: [[1, 0, '#ffcc00'], [2, 0, '#ffcc00'], /* ... */] },
  ],
}
```

---

## API Reference

### `<DotDisplay>`

The single canvas component. Renders all `SceneObject` positions each frame.

```tsx
<DotDisplay
  width={64}        // dot columns (canvas width = width * dotSize)
  height={48}       // dot rows    (canvas height = height * dotSize)
  dotSize={4}       // pixels per dot (default: 4)
  bgColor="#000000" // background color (default: '#000000')
  objects={objects} // SceneObject[] from useGameLoop
  className="..."   // forwarded to <canvas>
  style={{}}        // forwarded to <canvas>
/>
```

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| `width` | `number` | ✓ | — | Dot columns |
| `height` | `number` | ✓ | — | Dot rows |
| `dotSize` | `number` | | `4` | Pixels per dot |
| `bgColor` | `string` | | `'#000000'` | Canvas background color |
| `objects` | `SceneObject[]` | ✓ | — | Objects to render |
| `className` | `string` | | — | CSS class for `<canvas>` |
| `style` | `CSSProperties` | | — | Inline styles for `<canvas>` |

---

### `useGameLoop(fps?)`

Starts a fixed-FPS game loop and returns the scene API.

```ts
const { objects, addObject, removeObject, scene } = useGameLoop(60)
```

| Return value | Type | Description |
|---|---|---|
| `objects` | `SceneObject[]` | Reactive array for rendering (pass to `<DotDisplay>`) |
| `addObject` | `(config: SceneObjectConfig) => SceneObject` | Add an object to the scene |
| `removeObject` | `(id: string) => void` | Remove an object by ID |
| `scene` | `SceneManager` | Direct scene access for advanced use (see below) |

**`fps`** defaults to `60`. Changing it restarts the loop.

**Adding and mutating objects:**

```tsx
// Add once (e.g. in useEffect)
const player = addObject({ id: 'player', x: 0, y: 0, sprite: playerSprite })

// Mutate directly inside a tick handler — no setState needed
scene.events.on('tick', () => {
  const p = scene.get('player')
  p.vx = keys.has('ArrowRight') ? 30 : 0
})
```

> **Important:** Mutate `SceneObject` properties (`x`, `y`, `vx`, `vy`, `visible`) directly.
> The engine reads them each tick. Calling `setState` inside a tick handler causes unnecessary re-renders.

---

### `useSprite(json)`

Parses a `SpriteJSON` into an internal `Sprite` object. The result is memoized.

```ts
const sprite = useSprite(playerJSON)
// Pass sprite to addObject({ sprite })
```

Call `useSprite` at the component top level (React rules of hooks apply).
For dynamically generated JSON, wrap the value in `useMemo` first:

```tsx
const floorSprite = useSprite(useMemo(() => makeFloorJSON(width, height), [width, height]))
```

---

### `useCollision(scene, options)`

Registers collision and out-of-bounds detection. Returns the most recent event.

```ts
const { lastEvent } = useCollision(scene, {
  mode: 'aabb',        // 'aabb' (default) or 'pixel'
  display: DISPLAY,    // required — used for out-of-bounds detection
  pairs: [['bullet', 'enemy']],  // optional — restrict which pairs to check
})
```

| Option | Type | Default | Description |
|---|---|---|---|
| `mode` | `'aabb' \| 'pixel'` | `'aabb'` | Collision algorithm |
| `display` | `DisplayConfig` | required | Screen bounds for `outofbounds` events |
| `pairs` | `[string, string][]` | all pairs | ID prefix pairs to check (improves performance) |

**`mode: 'aabb'`** — bounding-box collision. Fast, suitable for most games.  
**`mode: 'pixel'`** — dot-level precision. Slower; use only when bounding-box is not accurate enough.

**Handling events:**

```tsx
useEffect(() => {
  if (!lastEvent) return
  if (lastEvent.type === 'collision') {
    const { a, b } = lastEvent
    removeObject(a.id)
    removeObject(b.id!)
  }
  if (lastEvent.type === 'outofbounds') {
    removeObject(lastEvent.a.id)
  }
}, [lastEvent])
```

---

### Types

```ts
// Define your sprite data
interface SpriteJSON {
  width: number
  height: number
  frames: SpriteFrameJSON[]
  frameRate?: number
}

interface SpriteFrameJSON {
  pixels: [x: number, y: number, color: string][]
}

// Configure the canvas display
interface DisplayConfig {
  width: number    // dot columns
  height: number   // dot rows
  dotSize: number  // pixels per dot
  bgColor?: string
}

// Pass to addObject()
interface SceneObjectConfig {
  id?: string       // auto-generated UUID if omitted
  x?: number        // initial x in dots (default: 0)
  y?: number        // initial y in dots (default: 0)
  vx?: number       // velocity x in dots/s (default: 0)
  vy?: number       // velocity y in dots/s (default: 0)
  sprite: Sprite    // from useSprite()
  visible?: boolean // default: true
  z?: number        // z-order, higher = in front (default: 0)
}

// Returned from addObject() and scene.get()
interface SceneObject {
  id: string
  x: number
  y: number
  vx: number
  vy: number
  sprite: Sprite
  visible: boolean
  z: number
  currentFrame: number  // current animation frame index
}

// Emitted by useCollision
interface CollisionEvent {
  type: 'collision' | 'outofbounds'
  a: SceneObject
  b?: SceneObject   // undefined for 'outofbounds'
  timestamp: number // performance.now()
}
```

---

## Advanced: react-dotgame/core

Import low-level classes directly when you need headless access (e.g. non-React environments or custom render loops).

```ts
import { GameLoop, SceneManager, EventEmitter } from 'react-dotgame/core'

const scene = new SceneManager()
const loop = new GameLoop(60, (dt) => scene.update(dt))
loop.start()

scene.events.on('tick', (dt) => {
  // runs every frame after scene.update()
})
```

**`SceneManager`**

| Method | Signature | Description |
|---|---|---|
| `add` | `(config: SceneObjectConfig) => SceneObject` | Add object |
| `remove` | `(id: string) => void` | Remove object |
| `get` | `(id: string) => SceneObject` | Get object by ID |
| `getAll` | `() => SceneObject[]` | Get all objects |
| `update` | `(dt: number) => void` | Advance positions by delta-time |
| `events` | `EventEmitter` | Subscribe to `'tick'` events |

**`GameLoop`**

| Method | Description |
|---|---|
| `start()` | Begin the RAF loop |
| `stop()` | Cancel and clean up |

---

## Examples

Three runnable examples are included in the repository:

| Example | What it shows | Command |
|---|---|---|
| `basic` | Static sprite rendering, minimal setup | `npm run example:basic` |
| `shooter` | Keyboard input, dynamic objects, AABB collision | `npm run example:shooter` |
| `platformer` | Gravity, jump physics, multiple floor detection | `npm run example:platformer` |

```bash
# Clone and run an example
git clone https://github.com/your-org/react-dotgame
cd react-dotgame
npm install
npm run example:shooter
```

---

## License

MIT
