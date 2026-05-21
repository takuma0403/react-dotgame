// ─── 共有プリミティブ ───────────────────────────────────────────────────────

type Pixel = [x: number, y: number, color: string]

// ─── 外部型（ユーザーが記述する） ─────────────────────────────────────────

export interface SpriteFrameJSON {
  pixels: Pixel[]
}

export interface SpriteJSON {
  width: number
  height: number
  frames: SpriteFrameJSON[]
  frameRate?: number
}

export interface DisplayConfig {
  width: number
  height: number
  dotSize: number
  bgColor?: string
}

export interface SceneObjectConfig {
  id?: string
  x?: number
  y?: number
  vx?: number
  vy?: number
  sprite: Sprite
  visible?: boolean
  z?: number
}

export interface CollisionEvent {
  type: 'collision' | 'outofbounds'
  a: SceneObject
  b?: SceneObject
  timestamp: number
}

// ─── 内部型（パース・処理済み） ────────────────────────────────────────────

export interface SpriteFrame {
  index: number
  pixels: readonly Pixel[]
}

export interface Sprite {
  width: number
  height: number
  frameRate: number
  frames: SpriteFrame[]
}

export interface SceneObject {
  id: string
  x: number
  y: number
  vx: number
  vy: number
  sprite: Sprite
  visible: boolean
  z: number
  currentFrame: number
}

// ─── イベントシステム用型 ──────────────────────────────────────────────────

export interface GameLoopEvents {
  tick: (dt: number) => void
  start: () => void
  stop: () => void
}

export interface CollisionEvents {
  collision: (event: CollisionEvent) => void
  outofbounds: (event: CollisionEvent) => void
}
