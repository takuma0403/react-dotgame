/*
 * platformer — 重力・ジャンプ・プラットフォーム着地のサンプル
 *
 * このサンプルでは以下を確認できます:
 *   - scene.events.on('tick') 内で重力（vy += g * dt）を毎フレーム適用する方法
 *   - tick ハンドラ内で SceneObject の位置を手動チェックして着地判定を行う方法
 *   - useCollision を使わずに手動で物理演算・当たり判定を実装する方法
 *   - 接地フラグを useRef で管理してジャンプ入力を制御する方法
 *
 * 操作:
 *   ArrowLeft / ArrowRight: 左右に移動
 *   Space / ArrowUp: ジャンプ（接地中のみ）
 */

import { useEffect, useCallback, useRef, useMemo } from 'react'
import { DotDisplay, useGameLoop, useSprite } from 'react-dotgame'
import type { SpriteJSON } from 'react-dotgame'

const DISPLAY = { width: 80, height: 80, dotSize: 6 }

const GRAVITY       = 120   // 重力加速度（dot/秒²）
const JUMP_VELOCITY = -60   // ジャンプ初速（dot/秒）、負値 = 上方向
const MOVE_SPEED    = 25    // 左右移動速度（dot/秒）
const FLOOR_Y       = 64    // 地面の y 座標（ドット単位）
const PLAYER_H      = 8     // プレイヤーの高さ（ドット）
const PLAYER_W      = 6     // プレイヤーの幅（ドット）

/* プラットフォーム定義: 上面 y 座標と x 範囲 */
const PLATFORMS = [
  { x: 10, y: 52, w: 20 },
  { x: 50, y: 40, w: 24 },
]

/*
 * playerJSON — 2 フレームアニメーションのスプライト
 *   frame[0]: 通常の立ちポーズ
 *   frame[1]: ジャンプ中ポーズ（腕を上げる）
 *   frameRate: 4 fps でフレームが自動進行する
 */
const playerJSON: SpriteJSON = {
  width: PLAYER_W,
  height: PLAYER_H,
  frames: [
    {
      pixels: [
        [2, 0, '#ffcc88'], [3, 0, '#ffcc88'],
        [1, 1, '#ffcc88'], [2, 1, '#ffcc88'], [3, 1, '#ffcc88'], [4, 1, '#ffcc88'],
        [1, 2, '#4488ff'], [2, 2, '#4488ff'], [3, 2, '#4488ff'], [4, 2, '#4488ff'],
        [2, 3, '#4488ff'], [3, 3, '#4488ff'],
        [0, 3, '#ffcc88'], [5, 3, '#ffcc88'],
        [1, 4, '#334499'], [2, 4, '#334499'], [3, 4, '#334499'], [4, 4, '#334499'],
        [1, 5, '#334499'], [4, 5, '#334499'],
        [1, 6, '#2233aa'], [4, 6, '#2233aa'],
        [1, 7, '#1122aa'], [4, 7, '#1122aa'],
      ],
    },
    {
      pixels: [
        [2, 0, '#ffcc88'], [3, 0, '#ffcc88'],
        [1, 1, '#ffcc88'], [2, 1, '#ffcc88'], [3, 1, '#ffcc88'], [4, 1, '#ffcc88'],
        [1, 2, '#4488ff'], [2, 2, '#4488ff'], [3, 2, '#4488ff'], [4, 2, '#4488ff'],
        [2, 3, '#4488ff'], [3, 3, '#4488ff'],
        [0, 2, '#ffcc88'], [5, 2, '#ffcc88'], // 腕を上げた位置（通常は y=3）
        [1, 4, '#334499'], [2, 4, '#334499'], [3, 4, '#334499'], [4, 4, '#334499'],
        [1, 5, '#334499'], [4, 5, '#334499'],
        [2, 6, '#2233aa'], [3, 6, '#2233aa'], // 脚を折りたたんだ形
      ],
    },
  ],
  frameRate: 4,
}

/*
 * makeFloorJSON — 床・プラットフォーム用スプライトを動的生成する関数
 *   上端 1 ドットを草色、残りを土色で塗りつぶす
 *   useMemo に渡して参照を安定させることで useSprite の不要な再パースを防ぐ
 */
function makeFloorJSON(w: number, h: number): SpriteJSON {
  const pixels: [number, number, string][] = []
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      pixels.push([x, y, y === 0 ? '#88cc44' : '#664422'])
    }
  }
  return { width: w, height: h, frames: [{ pixels }], frameRate: 1 }
}

export function App() {
  /*
   * useGameLoop(fps) — ゲームループと SceneManager を管理するフック
   *   objects: DotDisplay に渡す SceneObject[]
   *   addObject: シーンにオブジェクトを追加する
   *   scene: SceneManager への直接参照。毎フレームの位置参照・書き換えに使う
   */
  const { objects, addObject, scene } = useGameLoop(60)

  /*
   * makeFloorJSON を useMemo でメモ化してから useSprite に渡す。
   * 関数の戻り値はレンダリングごとに新しいオブジェクトになるため、
   * useMemo なしだと useSprite が毎回再パースしてしまう。
   */
  const floor1JSON   = useMemo(() => makeFloorJSON(DISPLAY.width, 16), [])
  const plat0JSON    = useMemo(() => makeFloorJSON(PLATFORMS[0].w, 4), [])
  const plat1JSON    = useMemo(() => makeFloorJSON(PLATFORMS[1].w, 4), [])
  const playerSprite = useSprite(playerJSON)
  const floor1Sprite = useSprite(floor1JSON)
  const plat0Sprite  = useSprite(plat0JSON)
  const plat1Sprite  = useSprite(plat1JSON)

  const keysRef     = useRef<Set<string>>(new Set())
  /*
   * groundedRef — 接地状態を ref で管理する理由:
   *   tick ハンドラ（着地判定）と keydown ハンドラ（ジャンプ入力）の両方から
   *   同期的に読み書きする必要がある。state にすると非同期更新になりフレーム内で整合しない。
   */
  const groundedRef = useRef(false)

  useEffect(() => {
    addObject({ id: 'floor',  x: 0,              y: FLOOR_Y,        vx: 0, vy: 0, sprite: floor1Sprite, z: 1 })
    addObject({ id: 'plat-0', x: PLATFORMS[0].x, y: PLATFORMS[0].y, vx: 0, vy: 0, sprite: plat0Sprite,  z: 1 })
    addObject({ id: 'plat-1', x: PLATFORMS[1].x, y: PLATFORMS[1].y, vx: 0, vy: 0, sprite: plat1Sprite,  z: 1 })
    addObject({
      id: 'player',
      x: DISPLAY.width / 2 - PLAYER_W / 2,
      y: FLOOR_Y - PLAYER_H, // 床の上面に合わせて初期配置
      vx: 0,
      vy: 0,
      sprite: playerSprite,
      z: 10,
    })
  }, [])

  /*
   * scene.events.on('tick', handler) — 毎フレームのゲームロジックを記述する場所
   *
   * tick は SceneManager.update(dt) の末尾（位置・フレーム更新後）で発火する。
   * ハンドラ内では「今フレームの y 移動が適用済み」の player.y を参照できる。
   *
   * 重力の実装:
   *   player.vy += GRAVITY * dt で速度を加算する。
   *   vy の変化は SceneManager.update() の「次の呼び出し」で y に反映される。
   *   （現フレームの移動は既に完了しているため）
   */
  useEffect(() => {
    const unsub = scene.events.on('tick', (dt) => {
      const player = scene.get('player')
      if (!player) return

      player.vy += GRAVITY * dt
      player.vy = Math.min(player.vy, 150) // 落下速度の上限

      const footY = player.y + PLAYER_H
      let landed  = false

      /* メイン床への着地: 足元が FLOOR_Y に達し、かつ下方向に移動中 */
      if (footY >= FLOOR_Y && player.vy >= 0) {
        player.y  = FLOOR_Y - PLAYER_H
        player.vy = 0
        landed    = true
      }

      /*
       * プラットフォームへの着地
       *   crossedFloor: 前フレームは上方にいて今フレームで床を越えたか
       *                 → 下からすり抜けて乗ってしまう現象を防ぐ
       */
      if (!landed) {
        for (const plat of PLATFORMS) {
          const prevFootY    = footY - player.vy * dt // 前フレームの足元 y を逆算
          const inXRange     = player.x + PLAYER_W > plat.x && player.x < plat.x + plat.w
          const crossedFloor = prevFootY <= plat.y && footY >= plat.y
          if (inXRange && crossedFloor && player.vy >= 0) {
            player.y  = plat.y - PLAYER_H
            player.vy = 0
            landed    = true
            break
          }
        }
      }

      groundedRef.current = landed

      let vx = 0
      if (keysRef.current.has('ArrowLeft'))  vx = -MOVE_SPEED
      if (keysRef.current.has('ArrowRight')) vx = MOVE_SPEED
      player.vx = vx
      player.x  = Math.max(0, Math.min(DISPLAY.width - PLAYER_W, player.x))
    })
    return unsub
  }, [scene])

  /* useCallback でメモ化する理由: addEventListener/removeEventListener で同じ参照が必要なため */
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    keysRef.current.add(e.code)
    if ((e.code === 'Space' || e.code === 'ArrowUp') && groundedRef.current) {
      e.preventDefault()
      const player = scene.get('player')
      if (!player) return
      /*
       * scene.get('player') で取得した SceneObject の vy を直接書き換える。
       * SceneManager.update() の次の呼び出しで y に反映される。
       */
      player.vy = JUMP_VELOCITY
      groundedRef.current = false // 空中では再ジャンプ不可
    }
  }, [scene])

  const handleKeyUp = useCallback((e: KeyboardEvent) => {
    keysRef.current.delete(e.code)
  }, [])

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
    }
  }, [handleKeyDown, handleKeyUp])

  return (
    <div style={{ textAlign: 'center' }}>
      <h2 style={{ color: '#fff', fontFamily: 'monospace' }}>
        platformer — 矢印:移動 / Space or ↑:ジャンプ
      </h2>
      {/*
       * DotDisplay — objects に useGameLoop の objects をそのまま渡す。
       * SceneObject の x/y/currentFrame は SceneManager が直接ミューテーションするため、
       * React state の更新なしに毎フレーム最新の状態が描画される。
       */}
      <DotDisplay
        width={DISPLAY.width}
        height={DISPLAY.height}
        dotSize={DISPLAY.dotSize}
        bgColor="#112233"
        objects={objects}
        style={{ display: 'block', margin: '0 auto', border: '2px solid #445' }}
      />
    </div>
  )
}
