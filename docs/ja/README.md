# react-dotgame

[![npm version](https://img.shields.io/npm/v/react-dotgame)](https://www.npmjs.com/package/react-dotgame)
[![license](https://img.shields.io/npm/l/react-dotgame)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-blue)](https://www.typescriptlang.org/)

> ドット絵ゲームを作る React コンポーネントライブラリ — 画像ファイル不要、スプライトは純粋な JSON で定義。

ドットの座標と色を JSON データとして定義するだけでゲームのスプライトを描画できます。pygame のゲームループ設計思想を React / Canvas API に持ち込んだライブラリです。

**[English README](../../README.md)**

---

## 特徴

- **画像ファイル不要** — スプライトは `[x, y, color]` タプルの JSON で定義
- **React hooks + Canvas** — ゲームループ内で `setState` を呼ばず、Canvas 2D を直接操作
- **ゲームループ** — `useGameLoop` で固定 FPS + デルタタイム駆動のループ
- **衝突判定** — `useCollision` で AABB（高速）とピクセル完全の2モード
- **マルチフレームアニメーション** — 複数フレームと `frameRate` を宣言するだけ、再生はエンジンが担当
- **TypeScript strict 対応** — 全型定義をエクスポート、`any` 禁止

---

## インストール

```bash
npm install react-dotgame
```

**ピア依存:** React ≥ 18

---

## クイックスタート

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

canvas は `64 × 6 = 384px` 幅、`48 × 6 = 288px` 高さで描画されます。1ドット = 6 × 6ピクセルです。

---

## SpriteJSON フォーマット

スプライトは色付きドットのスパースリストで定義します。透明なドットは省略するだけです。

```ts
interface SpriteJSON {
  width: number            // スプライト幅（ドット単位）
  height: number           // スプライト高さ（ドット単位）
  frames: SpriteFrameJSON[]
  frameRate?: number       // フレームレート（デフォルト: 1）
}

interface SpriteFrameJSON {
  pixels: [x: number, y: number, color: string][]
}
```

**単一フレーム（静止スプライト）:**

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

**マルチフレーム（アニメーションスプライト）:**

```ts
const flame: SpriteJSON = {
  width: 4,
  height: 6,
  frameRate: 8,   // 8 FPS アニメーション
  frames: [
    { pixels: [[1, 0, '#ff8800'], [2, 0, '#ff8800'], /* ... */] },
    { pixels: [[1, 0, '#ffcc00'], [2, 0, '#ffcc00'], /* ... */] },
  ],
}
```

---

## API リファレンス

### `<DotDisplay>`

単一の Canvas コンポーネント。毎フレーム、全 `SceneObject` の位置を描画します。

```tsx
<DotDisplay
  width={64}        // ドット列数（canvas幅 = width * dotSize）
  height={48}       // ドット行数（canvas高さ = height * dotSize）
  dotSize={4}       // 1ドット当たりのピクセル数（デフォルト: 4）
  bgColor="#000000" // 背景色（デフォルト: '#000000'）
  objects={objects} // useGameLoop から受け取る SceneObject[]
  className="..."   // <canvas> に転送
  style={{}}        // <canvas> に転送
/>
```

| Props | 型 | 必須 | デフォルト | 説明 |
|---|---|---|---|---|
| `width` | `number` | ✓ | — | ドット列数 |
| `height` | `number` | ✓ | — | ドット行数 |
| `dotSize` | `number` | | `4` | 1ドット当たりのピクセル数 |
| `bgColor` | `string` | | `'#000000'` | Canvas の背景色 |
| `objects` | `SceneObject[]` | ✓ | — | 描画するオブジェクト |
| `className` | `string` | | — | `<canvas>` への CSS クラス |
| `style` | `CSSProperties` | | — | `<canvas>` へのインラインスタイル |

---

### `useGameLoop(fps?)`

固定 FPS のゲームループを開始し、シーン操作 API を返します。

```ts
const { objects, addObject, removeObject, scene } = useGameLoop(60)
```

| 返り値 | 型 | 説明 |
|---|---|---|
| `objects` | `SceneObject[]` | 描画用リアクティブ配列（`<DotDisplay>` に渡す） |
| `addObject` | `(config: SceneObjectConfig) => SceneObject` | シーンにオブジェクトを追加 |
| `removeObject` | `(id: string) => void` | ID でオブジェクトを削除 |
| `scene` | `SceneManager` | 上級者向け直接シーンアクセス |

**`fps`** のデフォルトは `60`。変更するとループが再起動します。

**オブジェクトの追加と更新:**

```tsx
// 一度だけ追加（useEffect 内など）
const player = addObject({ id: 'player', x: 0, y: 0, sprite: playerSprite })

// tick ハンドラ内で直接ミューテーション — setState 不要
scene.events.on('tick', () => {
  const p = scene.get('player')
  p.vx = keys.has('ArrowRight') ? 30 : 0
})
```

> **重要:** `SceneObject` のプロパティ（`x`、`y`、`vx`、`vy`、`visible`）は直接書き換えてください。
> エンジンが毎ティック読み取ります。tick ハンドラ内で `setState` を呼ぶと不要な再レンダリングが発生します。

---

### `useSprite(json)`

`SpriteJSON` を内部の `Sprite` オブジェクトにパースします。結果はメモ化されます。

```ts
const sprite = useSprite(playerJSON)
// addObject({ sprite }) に渡す
```

コンポーネントのトップレベルで呼び出してください（React の hooks ルールが適用されます）。
動的に生成した JSON の場合は先に `useMemo` でラップしてください：

```tsx
const floorSprite = useSprite(useMemo(() => makeFloorJSON(width, height), [width, height]))
```

---

### `useCollision(scene, options)`

衝突判定と画面外検知を登録し、最新のイベントを返します。

```ts
const { lastEvent } = useCollision(scene, {
  mode: 'aabb',        // 'aabb'（デフォルト）または 'pixel'
  display: DISPLAY,    // 必須 — 画面外判定に使用
  pairs: [['bullet', 'enemy']],  // 省略可 — チェックするIDプレフィックスペア
})
```

| オプション | 型 | デフォルト | 説明 |
|---|---|---|---|
| `mode` | `'aabb' \| 'pixel'` | `'aabb'` | 衝突判定アルゴリズム |
| `display` | `DisplayConfig` | 必須 | `outofbounds` 判定用の画面サイズ |
| `pairs` | `[string, string][]` | 全ペア | チェックするIDプレフィックスペア（パフォーマンス改善） |

**`mode: 'aabb'`** — バウンディングボックス衝突。高速で、ほとんどのゲームに適しています。  
**`mode: 'pixel'`** — ドット単位の精密判定。低速；バウンディングボックスでは精度が足りない場合のみ使用してください。

**イベント処理:**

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

### 型定義

```ts
// スプライトデータを定義する
interface SpriteJSON {
  width: number
  height: number
  frames: SpriteFrameJSON[]
  frameRate?: number
}

interface SpriteFrameJSON {
  pixels: [x: number, y: number, color: string][]
}

// Canvas の表示設定
interface DisplayConfig {
  width: number    // ドット列数
  height: number   // ドット行数
  dotSize: number  // 1ドット当たりのピクセル数
  bgColor?: string
}

// addObject() に渡す
interface SceneObjectConfig {
  id?: string       // 省略時は UUID が自動生成される
  x?: number        // 初期 x（ドット単位、デフォルト: 0）
  y?: number        // 初期 y（ドット単位、デフォルト: 0）
  vx?: number       // x 方向速度（ドット/秒、デフォルト: 0）
  vy?: number       // y 方向速度（ドット/秒、デフォルト: 0）
  sprite: Sprite    // useSprite() で取得
  visible?: boolean // デフォルト: true
  z?: number        // z オーダー（大きいほど前面、デフォルト: 0）
}

// addObject() と scene.get() が返す
interface SceneObject {
  id: string
  x: number
  y: number
  vx: number
  vy: number
  sprite: Sprite
  visible: boolean
  z: number
  currentFrame: number  // 現在のアニメーションフレームインデックス
}

// useCollision が発火する
interface CollisionEvent {
  type: 'collision' | 'outofbounds'
  a: SceneObject
  b?: SceneObject   // 'outofbounds' の場合は undefined
  timestamp: number // performance.now() ベース
}
```

---

## 上級者向け: react-dotgame/core

React 非依存のヘッドレスアクセスが必要な場合（非 React 環境やカスタムレンダーループなど）、低レイヤークラスを直接インポートできます。

```ts
import { GameLoop, SceneManager, EventEmitter } from 'react-dotgame/core'

const scene = new SceneManager()
const loop = new GameLoop(60, (dt) => scene.update(dt))
loop.start()

scene.events.on('tick', (dt) => {
  // scene.update() 後に毎フレーム実行される
})
```

**`SceneManager`**

| メソッド | シグネチャ | 説明 |
|---|---|---|
| `add` | `(config: SceneObjectConfig) => SceneObject` | オブジェクトを追加 |
| `remove` | `(id: string) => void` | オブジェクトを削除 |
| `get` | `(id: string) => SceneObject` | ID でオブジェクトを取得 |
| `getAll` | `() => SceneObject[]` | 全オブジェクトを取得 |
| `update` | `(dt: number) => void` | デルタタイムで位置を更新 |
| `events` | `EventEmitter` | `'tick'` イベントをサブスクライブ |

**`GameLoop`**

| メソッド | 説明 |
|---|---|
| `start()` | RAF ループを開始 |
| `stop()` | キャンセルしてクリーンアップ |

---

## サンプル（examples）

リポジトリには3つの実行可能なサンプルが含まれています：

| サンプル | 内容 | コマンド |
|---|---|---|
| `basic` | 静止スプライトの描画、最小構成 | `npm run example:basic` |
| `shooter` | キー操作、動的オブジェクト管理、AABB 衝突 | `npm run example:shooter` |
| `platformer` | 重力、ジャンプ物理、複数床判定 | `npm run example:platformer` |

```bash
# クローンしてサンプルを実行
git clone https://github.com/your-org/react-dotgame
cd react-dotgame
npm install
npm run example:shooter
```

---

## ライセンス

MIT
