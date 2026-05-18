# CLAUDE.md

このファイルは Claude Code が自動的に読む設定ファイル。
作業を始める前に `docs/reference/` のドキュメントを順に読むこと。

---

## まず読むべきドキュメント

```
docs/reference/00_overview.md          ← プロジェクト全体像
docs/reference/01_requirements.md      ← 機能要件・非機能要件
docs/reference/02_architecture.md      ← レイヤー設計・データフロー
docs/reference/03_file_structure.md    ← 全ファイルの役割
docs/reference/04_api_design.md        ← 公開 API の型・使用例
docs/reference/05_implementation_guide.md  ← 実装順序・設定ファイル
```

---

## プロジェクトの一言説明

ドット絵でゲームを描画する **React コンポーネントライブラリ**。
画像ファイルを使わず、ドットの座標と色を JSON で定義する。npm 公開予定。

---

## 絶対に守るルール（再掲）

1. `src/react/` 以外で React を import しない
2. ゲームループ内で `setState` を毎フレーム呼ばない（描画は canvas 直接操作）
3. 画像ファイルを使わない（描画データは SpriteJSON のみ）
4. 公開 API は `src/index.ts` からのみエクスポート
5. TypeScript strict モード・`any` 禁止

---

## 実装フェーズ（現在の優先順）

1. プロジェクト初期化（Vite + TypeScript セットアップ）
2. 型定義（`src/types/index.ts`）
3. コア層（EventEmitter → SpriteParser → Animator → DotPainter → CanvasRenderer → SceneManager → GameLoop → AABBEngine → PixelEngine）
4. React 層（useSprite → DotDisplay → useGameLoop → useCollision）
5. 公開 API エントリーポイント（`src/index.ts`）
6. ビルド設定（vite.config.ts / tsconfig.json）
7. examples（basic → shooter → platformer）

詳細は `docs/reference/05_implementation_guide.md` を参照。

---

## よく使うコマンド

```bash
npm run build      # ライブラリビルド（dist/ に出力）
npm run test       # テスト（watch モード）
npm run test:run   # テスト（1回実行）
npm run typecheck  # 型チェックのみ
```
