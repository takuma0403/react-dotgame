# 公開 API 設計

ユーザーが実際に触る API のみを定義する。内部クラスはここに載せない。

---

## コンポーネント

### `<DotDisplay>`

```tsx
import { DotDisplay } from 'react-dotgame'

<DotDisplay
  width={160}          // ドット解像度（列数）必須
  height={120}         // ドット解像度（行数）必須
  dotSize={4}          // 1dot を何 px で描画するか（default: 4）
  bgColor="#000000"    // 背景色（default: '#000000'）
  objects={objects}    // SceneObject の配列（useGameLoop から受け取る）
  className="game"     // HTMLCanvasElement に渡す（省略可）
  style={{ border: '1px solid #333' }}  // 同上（省略可）
/>
```

実際の canvas サイズは `width * dotSize` × `height * dotSize` px になる。
上記の例では `640 × 480` px の canvas が生成される。

---

## フック

### `useGameLoop(fps?)`

ゲームループ・シーン管理・オブジェクト操作の中心フック。

```ts
import { useGameLoop } from 'react-dotgame'

const {
  objects,        // SceneObject[]  ← DotDisplay の objects prop に渡す
  addObject,      // (config: SceneObjectConfig) => SceneObject
  removeObject,   // (id: string) => void
  scene,          // SceneManager（直接操作したい場合）
} = useGameLoop(60)  // fps, default: 60
```

**`addObject` の使い方**

```ts
const playerSprite = useSprite(playerSpriteJSON)

const player = addObject({
  x: 10,            // 初期座標（ドット単位）
  y: 50,
  vx: 5,            // 速度（dot/秒）
  vy: 0,
  sprite: playerSprite,
  z: 1,             // 描画順（大きいほど前面）
})
// player.id で後から参照できる
```

**毎フレーム処理を差し込む場合**

```ts
const { scene } = useGameLoop(60)

useEffect(() => {
  // scene.events は GameLoop の tick イベントを受け取れる
  const unsub = scene.events.on('tick', (dt) => {
    // dt: delta time（秒）
    // ここでゲームロジックを書く
  })
  return unsub  // cleanup
}, [scene])
```

---

### `useCollision(scene, options?)`

```ts
import { useCollision } from 'react-dotgame'

const { lastEvent } = useCollision(scene, {
  mode: 'aabb',           // 'aabb' | 'pixel'  (default: 'aabb')
  pairs: [                // 判定するペアを絞る（省略時は全組み合わせ）
    [player.id, enemy.id],
    [bullet.id, enemy.id],
  ],
})

// lastEvent の使い方
useEffect(() => {
  if (!lastEvent) return
  if (lastEvent.type === 'collision') {
    console.log(`${lastEvent.a.id} が ${lastEvent.b!.id} に当たった`)
  }
  if (lastEvent.type === 'outofbounds') {
    removeObject(lastEvent.a.id)
  }
}, [lastEvent])
```

**CollisionEvent の型**

```ts
interface CollisionEvent {
  type: 'collision' | 'outofbounds'
  a: SceneObject
  b?: SceneObject   // outofbounds のとき undefined
  timestamp: number
}
```

---

### `useSprite(json)`

```ts
import { useSprite, type SpriteJSON } from 'react-dotgame'

const shipJSON: SpriteJSON = {
  width: 5,
  height: 7,
  frames: [
    {
      pixels: [
        [2, 0, "#0ff"],
        [1, 1, "#fff"],
        [2, 1, "#fff"],
        [3, 1, "#fff"],
        [0, 2, "#0ff"],
        [2, 2, "#0ff"],
        [4, 2, "#0ff"],
      ]
    },
    {
      // 2フレーム目（エンジン噴射アニメ）
      pixels: [
        [2, 0, "#0ff"],
        [1, 1, "#fff"],
        [2, 1, "#fff"],
        [3, 1, "#fff"],
        [0, 2, "#0ff"],
        [2, 2, "#ff0"],  // 噴射色
        [4, 2, "#0ff"],
      ]
    }
  ],
  frameRate: 8
}

const shipSprite = useSprite(shipJSON)
// → Sprite（内部型）が返る。addObject の sprite prop に渡す
```

---

## 完全な使用例（シューティングゲーム）

```tsx
import { DotDisplay, useGameLoop, useCollision, useSprite } from 'react-dotgame'
import type { SpriteJSON } from 'react-dotgame'

const playerJSON: SpriteJSON = { /* ... */ }
const bulletJSON: SpriteJSON = { /* ... */ }
const enemyJSON:  SpriteJSON = { /* ... */ }

export function ShooterGame() {
  const { objects, addObject, removeObject, scene } = useGameLoop(60)
  const { lastEvent } = useCollision(scene)

  const playerSprite = useSprite(playerJSON)
  const bulletSprite = useSprite(bulletJSON)
  const enemySprite  = useSprite(enemyJSON)

  // 初期化
  useEffect(() => {
    addObject({ id: 'player', x: 40, y: 100, sprite: playerSprite })
    addObject({ id: 'enemy',  x: 40, y: 10,  sprite: enemySprite, vx: 2 })
  }, [])

  // 衝突イベントの処理
  useEffect(() => {
    if (!lastEvent) return
    if (lastEvent.type === 'collision') {
      if (lastEvent.a.id === 'bullet' || lastEvent.b?.id === 'bullet') {
        removeObject('bullet')
        removeObject('enemy')
      }
    }
    if (lastEvent.type === 'outofbounds') {
      removeObject(lastEvent.a.id)
    }
  }, [lastEvent])

  // キー操作
  const shoot = () => {
    const player = scene.get('player')
    if (!player) return
    addObject({
      id: 'bullet',
      x: player.x + 2,
      y: player.y - 1,
      vy: -15,
      sprite: bulletSprite,
    })
  }

  return (
    <div>
      <DotDisplay
        width={80}
        height={120}
        dotSize={5}
        objects={objects}
      />
      <button onClick={shoot}>発射</button>
    </div>
  )
}
```

---

## 上級者向け: コア層への直接アクセス

通常は不要だが、カスタム Renderer や特殊な衝突ロジックを実装したい場合に使う。

```ts
import { GameLoop, SceneManager, EventEmitter } from 'react-dotgame/core'
```

`react-dotgame/core` エントリーは `src/core/index.ts` から生成される。
通常の `react-dotgame` エントリーには含まれないため、バンドルサイズに影響しない。
