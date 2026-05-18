# アーキテクチャ設計

---

## レイヤー構成

```
┌─────────────────────────────────────────────────┐
│  ユーザーの React アプリ                          │
│  <DotDisplay> / useGameLoop() / useCollision()   │
└─────────────────┬───────────────────────────────┘
                  │ props / hooks
┌─────────────────▼───────────────────────────────┐
│  React 層  src/react/                            │
│  DotDisplay.tsx  useGameLoop.ts                  │
│  useCollision.ts  useSprite.ts                   │
│  ※ React に依存するコードはここだけ              │
└──────┬──────────┬──────────┬────────────────────┘
       │          │          │
┌──────▼──┐ ┌────▼────┐ ┌───▼──────────┐
│ Core 層  │ │Renderer │ │ Collision 層  │
│src/core/ │ │src/     │ │src/collision/ │
│GameLoop  │ │renderer/│ │AABBEngine     │
│SceneMgr  │ │Canvas   │ │PixelEngine    │
│EventEmit │ │Renderer │ └───────────────┘
└──────────┘ │DotPaint │
             └─────────┘
       │
┌──────▼──────────┐
│ Sprite 層        │
│ src/sprite/      │
│ SpriteParser     │
│ Animator         │
└─────────────────┘
       │
┌──────▼──────────┐
│ 型定義           │
│ src/types/       │
│ index.ts         │
└─────────────────┘
```

---

## 各レイヤーの責務と制約

### React 層 (`src/react/`)

**責務**
- React のライフサイクルとコアエンジンを橋渡しする
- canvas 要素の mount / unmount を管理する
- フックで使いやすい API を提供する

**制約**
- React を import するのはこのレイヤーだけ
- ゲームロジックをここに書かない（コア層に委譲する）
- 毎フレーム `setState` を呼ばない

---

### Core 層 (`src/core/`)

**責務**

`GameLoop` — requestAnimationFrame によるフレームループ管理
- FPS 制御
- delta time の計算と配布
- start / stop

`SceneManager` — シーン上のオブジェクト群の管理
- オブジェクトの追加・削除・取得
- 毎フレームの位置更新（velocity × dt）
- Animator の呼び出し（フレームアニメーション進行）

`EventEmitter` — 型安全なイベントバス
- on / off / emit
- 購読解除関数を返す（メモリリーク対策）
- React に依存しない純粋実装

**制約**
- React を import しない
- DOM に直接触れない（canvas 操作は Renderer 層に任せる）
- 副作用は start/stop で明示的に管理する

---

### Renderer 層 (`src/renderer/`)

**責務**

`CanvasRenderer` — canvas 2D コンテキストへの描画オーケストレーション
- 毎フレームのクリア
- Z オーダーによるオブジェクトのソートと描画委譲
- `imageSmoothingEnabled = false`（ドット絵のぼかし防止）

`DotPainter` — 1 オブジェクトのドット描画
- SpriteJSON の pixels 配列を canvas 矩形に変換
- 状態を持たない純粋関数モジュール（`const DotPainter = { paint(...) {} }`）

**制約**
- React を import しない
- canvas 以外の DOM を操作しない

---

### Collision 層 (`src/collision/`)

**責務**

`AABBEngine` — 矩形ベースの衝突検知（デフォルト）
- 全オブジェクトペア（または指定ペア）の矩形重なり判定
- `collision` / `outofbounds` イベントを EventEmitter 経由で発行

`PixelEngine` — ドット単位の精密衝突検知（オプション）
- まず AABB で絞り込んでから精密判定（二段階）
- 重い処理なので必要時のみ使うことをドキュメントに明記する

**制約**
- React を import しない
- 判定ロジックを SceneManager に混ぜない

---

### Sprite 層 (`src/sprite/`)

**責務**

`SpriteParser` — SpriteJSON → 内部 Sprite オブジェクトへの変換とバリデーション
- ピクセル座標の範囲チェック
- 色文字列の正規化
- エラーメッセージを分かりやすく

`Animator` — フレームアニメーションの進行
- delta time を受け取り frameRate に従って currentFrame を更新
- フレーム数 1 のスプライトはスキップ

---

## データフロー（1フレームの流れ）

```
requestAnimationFrame
  └─ GameLoop.tick(now)
       ├─ dt を計算
       ├─ SceneManager.update(dt)
       │    ├─ 各 obj の x += vx * dt, y += vy * dt
       │    └─ Animator.update(obj, dt)  → currentFrame 更新
       ├─ CollisionEngine.check()
       │    └─ 衝突があれば EventEmitter.emit('collision', event)
       └─ CanvasRenderer.render(objects)
            ├─ ctx.clearRect(...)
            └─ DotPainter.paint(ctx, obj, config)  × n個
```

---

## React との統合パターン

ゲームループと React の再レンダリングは **切り離す**。

```
canvas 描画  ←── requestAnimationFrame（毎フレーム、React 外）
React state  ←── addObject / removeObject 時のみ更新
```

`useRef` で canvas と SceneManager を保持し、React の再レンダリングを起こさずに毎フレーム描画する。`useState` は「オブジェクトの存在リスト」など UI 側に見せる必要がある情報だけに使う。

---

## 将来の拡張を想定した設計判断

| 判断 | 理由 |
|---|---|
| Renderer を独立したクラスにする | 将来 WebGL Renderer への差し替えを可能にする |
| CollisionEngine を差し替え可能にする | 空間分割（四分木など）への移行を想定 |
| EventEmitter を独自実装にする | ブラウザ・Node.js どちらでも動く。外部依存ゼロ |
| SpriteJSON を外部型と内部型で分ける | 公開 API の安定性を保ちながら内部表現を変更できる |
