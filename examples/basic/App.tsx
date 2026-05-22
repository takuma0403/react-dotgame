/*
 * basic — 静止スプライト表示の最小サンプル
 *
 * このサンプルでは以下を確認できます:
 *   - SpriteJSON でドット絵データを定義する方法
 *   - useSprite で SpriteJSON を内部型 Sprite に変換する方法
 *   - useGameLoop でシーンを初期化し、addObject でオブジェクトを配置する方法
 *   - DotDisplay で canvas にドット絵を表示する方法
 *
 * 操作: なし（静止表示のみ）
 */

import { useEffect } from 'react'
import { DotDisplay, useGameLoop, useSprite } from 'react-dotgame'
import type { SpriteJSON } from 'react-dotgame'

/*
 * DISPLAY — 画面設定
 *   width/height: ドット解像度（px ではない）
 *   dotSize: 1 ドットを何 px で描画するか
 *   実際の canvas サイズ = width*dotSize × height*dotSize px
 */
const DISPLAY = { width: 64, height: 48, dotSize: 6 }

/*
 * SpriteJSON — ユーザーが定義するスプライトデータ
 *   width/height: スプライトのドットサイズ（px ではない）
 *   frames: フレームの配列。静止スプライトは 1 要素でよい
 *   frameRate: アニメーションの速度（fps）
 *
 * pixels の各要素は [x, y, color] のタプル。
 *   x/y: スプライト内のドット座標（左上が原点、0-indexed）
 *   color: CSS カラー文字列
 */
const characterJSON: SpriteJSON = {
  width: 8,
  height: 8,
  frames: [
    {
      pixels: [
        // 頭部
        [3, 0, '#ffcc88'], [4, 0, '#ffcc88'],
        [3, 1, '#ffcc88'], [4, 1, '#ffcc88'],
        // 胴体（青シャツ）
        [2, 2, '#4488ff'], [3, 2, '#4488ff'], [4, 2, '#4488ff'], [5, 2, '#4488ff'],
        [3, 3, '#4488ff'], [4, 3, '#4488ff'],
        // 腕
        [2, 3, '#ffcc88'], [5, 3, '#ffcc88'],
        // 脚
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
  /*
   * useGameLoop(fps) — ゲームループと SceneManager を管理するフック
   *   objects:      DotDisplay に渡す SceneObject[]。addObject/removeObject 時に更新される
   *   addObject:    SceneObjectConfig を受け取りシーンにオブジェクトを追加する
   */
  const { objects, addObject } = useGameLoop(60)

  /*
   * useSprite(json) — SpriteJSON を内部型 Sprite にパースして返す
   *   useMemo でメモ化されるため、再レンダリングのたびにパースが走ることはない
   */
  const characterSprite = useSprite(characterJSON)

  useEffect(() => {
    /*
     * addObject — SceneObjectConfig の各フィールド
     *   id:     scene.get(id) で後から参照する際のキー（省略すると UUID が自動生成される）
     *   x/y:    配置座標（ドット単位、左上が原点）
     *   vx/vy:  速度（dot/秒）。SceneManager.update(dt) が毎フレーム x += vx*dt を計算する
     *   sprite: useSprite で取得した Sprite を渡す
     */
    addObject({
      id: 'character',
      x: 28,   // 64 幅の中央付近（64/2 - 8/2）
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
      {/*
       * DotDisplay — canvas への描画を担うコンポーネント
       *   width/height: ドット解像度（DISPLAY と合わせる）
       *   dotSize:      1 ドット = 何 px か
       *   bgColor:      背景色（省略時 '#000000'）
       *   objects:      useGameLoop が返す SceneObject[] をそのまま渡す
       *                 DotDisplay 内部の rAF ループが毎フレーム render() を呼ぶ
       */}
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
