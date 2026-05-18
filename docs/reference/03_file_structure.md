# ディレクトリ構成

---

## 全体ツリー

```
react-dotgame/
├── src/
│   ├── react/                  # React 層（公開 API の入口）
│   │   ├── DotDisplay.tsx      # 描画コンポーネント
│   │   ├── useGameLoop.ts      # ゲームループフック
│   │   ├── useCollision.ts     # 衝突検知フック
│   │   └── useSprite.ts        # スプライトパースフック
│   │
│   ├── core/                   # コアエンジン（React 非依存）
│   │   ├── GameLoop.ts         # requestAnimationFrame ループ
│   │   ├── SceneManager.ts     # オブジェクト管理・位置更新
│   │   └── EventEmitter.ts     # 型安全イベントバス
│   │
│   ├── renderer/               # 描画エンジン（React 非依存）
│   │   ├── CanvasRenderer.ts   # canvas 描画オーケストレーション
│   │   └── DotPainter.ts       # ドット→矩形 変換描画
│   │
│   ├── collision/              # 衝突判定（React 非依存）
│   │   ├── AABBEngine.ts       # 矩形判定（デフォルト）
│   │   └── PixelEngine.ts      # ドット単位精密判定（オプション）
│   │
│   ├── sprite/                 # スプライト処理（React 非依存）
│   │   ├── SpriteParser.ts     # JSON → 内部型 変換・バリデーション
│   │   └── Animator.ts         # フレームアニメーション進行
│   │
│   ├── types/
│   │   └── index.ts            # 全型定義（外部型・内部型）
│   │
│   └── index.ts                # 公開 API の再エクスポート
│
├── tests/
│   ├── core/
│   │   ├── GameLoop.test.ts
│   │   ├── SceneManager.test.ts
│   │   └── EventEmitter.test.ts
│   ├── renderer/
│   │   └── DotPainter.test.ts
│   ├── collision/
│   │   ├── AABBEngine.test.ts
│   │   └── PixelEngine.test.ts
│   ├── sprite/
│   │   ├── SpriteParser.test.ts
│   │   └── Animator.test.ts
│   └── react/
│       ├── DotDisplay.test.tsx
│       ├── useGameLoop.test.tsx
│       └── useCollision.test.tsx
│
├── examples/
│   ├── basic/                  # 静止スプライト表示
│   ├── shooter/                # 移動 + 弾の衝突判定
│   └── platformer/             # 重力・ジャンプ
│
├── dist/                       # ビルド出力（git ignore）
│   ├── index.js                # ESM
│   ├── index.cjs               # CJS
│   ├── index.d.ts              # 型定義
│   └── core.js                 # コア層別エントリー（上級者向け）
│
├── docs/
│   └── reference/              # このドキュメント群
│
├── package.json
├── tsconfig.json
├── vite.config.ts
└── vitest.config.ts
```

---

## 各ファイルの詳細

### `src/index.ts`（公開 API エントリーポイント）

ここに列挙されたものだけが外部から使える API。内部クラスは直接エクスポートしない。

```ts
// コンポーネント・フック
export { DotDisplay } from './react/DotDisplay'
export { useGameLoop } from './react/useGameLoop'
export { useCollision } from './react/useCollision'
export { useSprite } from './react/useSprite'

// 型（ユーザーが型注釈に使う）
export type {
  SpriteJSON,
  DisplayConfig,
  SceneObjectConfig,
  SceneObject,
  CollisionEvent,
} from './types'
```

---

### `src/types/index.ts`（型定義）

**外部型**（ユーザーが直接書く・見る）と**内部型**（パース済み・処理用）を分ける。

```ts
// ---- 外部型（ユーザーが書く） ----

export interface SpriteJSON {
  width: number
  height: number
  frames: SpriteFrameJSON[]
  frameRate?: number          // default: 8
}

export interface SpriteFrameJSON {
  pixels: [x: number, y: number, color: string][]
}

export interface DisplayConfig {
  width: number               // ドット解像度（列数）
  height: number              // ドット解像度（行数）
  dotSize: number             // 1dot = n px
  bgColor?: string            // default: '#000000'
}

export interface SceneObjectConfig {
  id?: string                 // 省略時は crypto.randomUUID()
  x?: number                  // default: 0
  y?: number                  // default: 0
  vx?: number                 // 速度 dot/s, default: 0
  vy?: number                 // 速度 dot/s, default: 0
  sprite: Sprite              // SpriteParser.parse() 済みのもの
  visible?: boolean           // default: true
  z?: number                  // 描画順, default: 0
}

export interface CollisionEvent {
  type: 'collision' | 'outofbounds'
  a: SceneObject
  b?: SceneObject             // outofbounds は b が undefined
  timestamp: number
}

// ---- 内部型（パース・処理済み） ----

export interface Sprite {
  width: number
  height: number
  frameRate: number
  frames: SpriteFrame[]
}

export interface SpriteFrame {
  index: number
  pixels: readonly [x: number, y: number, color: string][]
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
```

---

### `src/core/GameLoop.ts`

```
責務: requestAnimationFrame ループの start / stop / FPS 制御
入力: fps (number), onUpdate (dt: number) => void
状態: rafId, lastTime
副作用: requestAnimationFrame の登録・解除
テスト方針: vi.useFakeTimers() で tick をシミュレート
```

---

### `src/core/SceneManager.ts`

```
責務: SceneObject の CRUD と毎フレーム更新
入力: SceneObjectConfig (add 時)
状態: Map<string, SceneObject>
副作用: なし（EventEmitter への emit は Collision 層が行う）
テスト方針: add → update → getAll の状態変化をユニットテスト
```

---

### `src/core/EventEmitter.ts`

```
責務: 型安全な pub/sub
型引数: Events extends Record<string, unknown>
メソッド: on / off / emit
戻り値: on は unsubscribe 関数を返す
テスト方針: emit → listener が呼ばれるか、off で止まるか
```

---

### `src/renderer/CanvasRenderer.ts`

```
責務: 毎フレームの canvas クリアと全オブジェクト描画
依存: DotPainter（描画委譲）, DisplayConfig
状態: CanvasRenderingContext2D
注意: コンストラクタで imageSmoothingEnabled = false を設定
テスト方針: canvas mock を使った描画呼び出し回数の検証
```

---

### `src/renderer/DotPainter.ts`

```
責務: 1 オブジェクトの pixels 配列を fillRect で描画
形態: 状態なし・純粋関数モジュール（static メソッドまたは named export）
注意: ドット座標は整数に floor してから dotSize 倍する
テスト方針: ctx mock で fillRect の呼び出し引数を検証
```

---

### `src/collision/AABBEngine.ts`

```
責務: SceneObject ペアの矩形重なり判定 + イベント発行
アルゴリズム: (a.x < b.x + b.w) && (a.x + a.w > b.x) && (縦も同様)
判定対象: pairs 指定があればそのペアのみ、なければ全組み合わせ
out-of-bounds: x < 0 || x > display.width || y < 0 || y > display.height
テスト方針: 重なる/重ならない座標でのイベント発行有無
```

---

### `src/sprite/SpriteParser.ts`

```
責務: SpriteJSON のバリデーションと Sprite への変換
バリデーション項目:
  - frames が空でない
  - 各 pixel の x が [0, width) 内
  - 各 pixel の y が [0, height) 内
  - color が有効な CSS 色文字列（簡易チェック: '#' で始まるか rgb() か）
エラー: throw new Error('わかりやすいメッセージ')
テスト方針: 正常系・各バリデーション違反のエラーケース
```

---

### `src/sprite/Animator.ts`

```
責務: delta time に基づく currentFrame の自動進行
状態: elapsed (number)  ← オブジェクトごとに持つか、インスタンスに持つか要検討
推奨: SceneManager が Animator インスタンスを Map で管理
フレーム数 1 のスプライトは何もしない（早期 return）
テスト方針: frameRate に合わせて currentFrame が進むか
```

---

### `src/react/DotDisplay.tsx`

```
責務: canvas 要素のマウント・サイズ設定・毎フレーム描画トリガー
props: DisplayConfig & { objects: SceneObject[], className?, style? }
内部: useRef で canvas と CanvasRenderer を保持
ライフサイクル:
  - mount: CanvasRenderer を生成
  - objects 変更時: renderer.render(objects) を呼ぶ
  - unmount: renderer.destroy()
注意: canvas のピクセルサイズ = width * dotSize × height * dotSize
```

---

### `src/react/useGameLoop.ts`

```
責務: GameLoop と SceneManager の管理・React へのブリッジ
戻り値: { objects, addObject, removeObject, scene }
objects (state): addObject/removeObject 時のみ更新（毎フレーム更新しない）
scene: SceneManager の ref（直接操作したい上級者向け）
cleanup: unmount 時に loop.stop()
```

---

### `src/react/useCollision.ts`

```
責務: CollisionEngine の管理と CollisionEvent の React への橋渡し
引数: scene (SceneManager), options { mode, pairs }
戻り値: { lastEvent }
lastEvent: 最新の CollisionEvent（useState で保持）
cleanup: unmount 時に engine.stop()
```

---

### `src/react/useSprite.ts`

```
責務: SpriteJSON → Sprite のパースとメモ化
実装: useMemo(() => SpriteParser.parse(json), [json])
エラー: SpriteParser がスローした場合はそのまま上に伝播
```
