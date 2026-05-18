# 実装ガイド（Claude Code 向け）

このファイルは実装の順番・判断基準・注意点を定める。
**コードを書く前にこのファイルを必ず読むこと。**

---

## 実装フェーズ

### フェーズ 1: プロジェクト初期化（最初にやること）

```bash
# 1. プロジェクトディレクトリを作成して Vite でセットアップ
npm create vite@latest react-dotgame -- --template react-ts
cd react-dotgame

# 2. 不要ファイルを削除（Vite のデモファイル）
# src/App.tsx, src/App.css, src/assets/, src/index.css, index.html の中身は後で整理

# 3. 必要な開発依存を追加
npm install -D vitest @testing-library/react @testing-library/jest-dom jsdom
npm install -D vite-plugin-dts @vitejs/plugin-react

# 4. ディレクトリ構成を作成
mkdir -p src/{react,core,renderer,collision,sprite,types}
mkdir -p tests/{react,core,renderer,collision,sprite}
mkdir -p examples/{basic,shooter,platformer}
```

---

### フェーズ 2: 型定義（`src/types/index.ts`）

**最初に型を固めてから実装に入る。** 型が変わると影響が広い。

実装すべき型（`03_file_structure.md` の型定義セクションを参照）:
- `SpriteJSON` / `SpriteFrameJSON`（外部型）
- `DisplayConfig`（外部型）
- `SceneObjectConfig`（外部型）
- `CollisionEvent`（外部型）
- `Sprite` / `SpriteFrame`（内部型）
- `SceneObject`（内部型）

---

### フェーズ 3: コア層（React なしで動く部分）

**実装順序:**

1. `src/core/EventEmitter.ts`
   - 最も依存が少ない。他のすべてが使う。
   - テストも同時に書く: `tests/core/EventEmitter.test.ts`

2. `src/sprite/SpriteParser.ts`
   - JSON → 内部型の変換のみ。副作用なし。テストしやすい。
   - テスト: `tests/sprite/SpriteParser.test.ts`

3. `src/sprite/Animator.ts`
   - SpriteParser に依存。delta time → currentFrame。
   - テスト: `tests/sprite/Animator.test.ts`

4. `src/renderer/DotPainter.ts`
   - canvas mock を使ったテストを先に書いてから実装（TDD 推奨）
   - テスト: `tests/renderer/DotPainter.test.ts`

5. `src/renderer/CanvasRenderer.ts`
   - DotPainter を使う。canvas 要素を受け取る。
   - テスト: `tests/renderer/CanvasRenderer.test.ts`

6. `src/core/SceneManager.ts`
   - Animator を呼ぶ。EventEmitter を持つ。
   - テスト: `tests/core/SceneManager.test.ts`

7. `src/core/GameLoop.ts`
   - `vi.useFakeTimers()` でテスト。
   - テスト: `tests/core/GameLoop.test.ts`

8. `src/collision/AABBEngine.ts`
   - SceneManager と EventEmitter に依存。
   - テスト: `tests/collision/AABBEngine.test.ts`

9. `src/collision/PixelEngine.ts`
   - AABBEngine を前段として使う（二段階判定）。
   - テスト: `tests/collision/PixelEngine.test.ts`

---

### フェーズ 4: React 層

1. `src/react/useSprite.ts`（useMemo のラッパー）
2. `src/react/DotDisplay.tsx`（canvas マウント・描画）
3. `src/react/useGameLoop.ts`（ループ + SceneManager のブリッジ）
4. `src/react/useCollision.ts`（CollisionEngine のブリッジ）

---

### フェーズ 5: 公開 API エントリーポイント

`src/index.ts` に再エクスポートをまとめる。

---

### フェーズ 6: ビルド設定

`vite.config.ts` と `tsconfig.json` を仕上げる。
`npm run build` で `dist/` が正しく生成されることを確認。

---

### フェーズ 7: examples

`examples/basic/` から順に実装して動作確認。

---

## 実装中の判断基準

### `any` を使いたくなったとき
→ 型引数・型ガード・unknown で解決する。どうしても無理な場合のみ `// eslint-disable-next-line @typescript-eslint/no-explicit-any` を付けてコメントで理由を書く。

### React を core/ 層で使いたくなったとき
→ 絶対にダメ。設計を見直して React 層に処理を移す。

### setState をゲームループ内で毎フレーム呼びたくなったとき
→ ダメ。canvas 描画は ref と直接 API 呼び出しで行う。state 更新はオブジェクトの追加・削除時のみ。

### SceneManager に描画ロジックを書きたくなったとき
→ ダメ。描画は CanvasRenderer / DotPainter の責務。

### 衝突判定を SceneManager の update() 内に書きたくなったとき
→ ダメ。CollisionEngine の責務。SceneManager は位置更新のみ。

---

## 設定ファイルのテンプレート

### `tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "lib": ["ES2020", "DOM"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "strict": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true,
    "outDir": "./dist",
    "skipLibCheck": true
  },
  "include": ["src"],
  "exclude": ["node_modules", "dist", "examples", "tests"]
}
```

### `vite.config.ts`

```ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import dts from 'vite-plugin-dts'
import { resolve } from 'path'

export default defineConfig({
  plugins: [
    react(),
    dts({ include: ['src'], insertTypesEntry: true }),
  ],
  build: {
    lib: {
      entry: {
        index: resolve(__dirname, 'src/index.ts'),
        core:  resolve(__dirname, 'src/core/index.ts'),
      },
      formats: ['es', 'cjs'],
      fileName: (format, entryName) =>
        format === 'es' ? `${entryName}.js` : `${entryName}.cjs`,
    },
    rollupOptions: {
      external: ['react', 'react-dom', 'react/jsx-runtime'],
      output: {
        globals: { react: 'React', 'react-dom': 'ReactDOM' },
      },
    },
  },
})
```

### `vitest.config.ts`

```ts
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    globals: true,
  },
})
```

### `tests/setup.ts`

```ts
import '@testing-library/jest-dom'
```

### `package.json`（重要部分のみ）

```json
{
  "name": "react-dotgame",
  "version": "0.1.0",
  "type": "module",
  "main": "./dist/index.cjs",
  "module": "./dist/index.js",
  "types": "./dist/index.d.ts",
  "exports": {
    ".": {
      "import": "./dist/index.js",
      "require": "./dist/index.cjs",
      "types": "./dist/index.d.ts"
    },
    "./core": {
      "import": "./dist/core.js",
      "types": "./dist/core.d.ts"
    }
  },
  "files": ["dist"],
  "scripts": {
    "build": "vite build",
    "test": "vitest",
    "test:run": "vitest run",
    "typecheck": "tsc --noEmit"
  },
  "peerDependencies": {
    "react": ">=18",
    "react-dom": ">=18"
  },
  "keywords": ["react", "game", "pixel", "dot", "canvas", "sprite"]
}
```

---

## テストの書き方指針

### コア層のテスト（DOM 不要）

```ts
// tests/core/EventEmitter.test.ts の例
import { describe, it, expect, vi } from 'vitest'
import { EventEmitter } from '../../src/core/EventEmitter'

describe('EventEmitter', () => {
  it('emit で listener が呼ばれる', () => {
    const ee = new EventEmitter<{ hit: { damage: number } }>()
    const fn = vi.fn()
    ee.on('hit', fn)
    ee.emit('hit', { damage: 10 })
    expect(fn).toHaveBeenCalledWith({ damage: 10 })
  })

  it('off で listener が止まる', () => {
    const ee = new EventEmitter<{ hit: { damage: number } }>()
    const fn = vi.fn()
    ee.on('hit', fn)
    ee.off('hit', fn)
    ee.emit('hit', { damage: 10 })
    expect(fn).not.toHaveBeenCalled()
  })

  it('on の戻り値で unsubscribe できる', () => {
    const ee = new EventEmitter<{ hit: { damage: number } }>()
    const fn = vi.fn()
    const unsub = ee.on('hit', fn)
    unsub()
    ee.emit('hit', { damage: 10 })
    expect(fn).not.toHaveBeenCalled()
  })
})
```

### canvas を使うテスト（DotPainter など）

```ts
// canvas の mock を作る
const mockCtx = {
  fillStyle: '',
  fillRect: vi.fn(),
}
const mockCanvas = {
  getContext: vi.fn().mockReturnValue(mockCtx),
} as unknown as HTMLCanvasElement
```

---

## 完成チェックリスト

フェーズごとに完了したら確認する。

### フェーズ 2（型定義）
- [ ] `src/types/index.ts` が TypeScript エラーなしでコンパイルされる

### フェーズ 3（コア層）
- [ ] `vitest run` がすべてパスする
- [ ] `tsc --noEmit` でエラーがない

### フェーズ 4（React 層）
- [ ] `<DotDisplay>` を使った最小コードが描画できる
- [ ] `useGameLoop` でオブジェクトが移動する

### フェーズ 5〜6（ビルド）
- [ ] `npm run build` が成功する
- [ ] `dist/index.js` / `dist/index.cjs` / `dist/index.d.ts` が存在する
- [ ] `dist/` の中に `src/` のコードが含まれていない

### フェーズ 7（examples）
- [ ] `examples/basic/` が Vite dev server で表示できる
- [ ] ドットが canvas に描画されている
