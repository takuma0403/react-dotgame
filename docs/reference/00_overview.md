# react-dotgame — プロジェクト概要

> Claude Code がこのプロジェクトを把握するための起点ドキュメント。
> 作業を始める前に必ずこのファイルと `01_` 〜 `05_` を順に読むこと。

---

## このパッケージとは

ドット絵でゲームディスプレイを描画する **React コンポーネントライブラリ**。

- 画像ファイルを一切使わない。ドットの座標と色を JSON で定義する。
- pygameに近い設計思想を React / Web に持ち込む。
- `<DotDisplay>` コンポーネントと `useGameLoop` / `useCollision` フックを公開 API とする。
- npm に公開予定（スコープなし）。パッケージ名は仮称 `react-dotgame`（後で変更可）。

---

## ドキュメント一覧

| ファイル | 内容 |
|---|---|
| `00_overview.md` | このファイル。全体像と読む順番 |
| `01_requirements.md` | 機能要件・非機能要件 |
| `02_architecture.md` | レイヤー構成と責務の分担 |
| `03_file_structure.md` | ディレクトリ構成と各ファイルの役割 |
| `04_api_design.md` | 公開 API の型・インターフェース定義 |
| `05_implementation_guide.md` | 実装の順番・注意点・判断基準 |

---

## 技術スタック

| 項目 | 採用技術 | 理由 |
|---|---|---|
| 言語 | TypeScript 5 (strict) | 型安全な公開 API |
| フレームワーク | React 18（peerDependencies） | バンドルに含めない |
| 描画 | Canvas 2D API | SVG より高速。ドット数が増えても対応できる |
| ビルド | Vite（ライブラリモード） | ESM / CJS 両出力、型定義ファイル生成 |
| テスト | Vitest + @testing-library/react | コア層は DOM 不要の純粋ユニットテスト |
| 公開 | npm（スコープなし） | 一般公開 |

---

## 絶対に守るルール

1. **React に依存するコードは `src/react/` だけに書く**。`src/core/` `src/renderer/` `src/collision/` `src/sprite/` は React を import しない。
2. **描画は毎フレーム canvas に直接書く**。React の state をゲームループで毎フレーム更新しない（パフォーマンス破綻を防ぐ）。
3. **画像ファイルを使わない**。描画データは常に `SpriteJSON` 形式の JSON のみ。
4. **公開 API は `src/index.ts` から再エクスポートされたものだけ**。内部クラスを直接使わせない。
5. **strict TypeScript**。`any` は使わない。型引数で解決する。
