/*
 * shooter — 移動・発射・衝突判定のサンプル
 *
 * このサンプルでは以下を確認できます:
 *   - useGameLoop + scene.events.on('tick') で毎フレームのゲームロジックを記述する方法
 *   - scene.get(id) で取得した SceneObject を直接ミューテーションして速度・位置を更新する方法
 *   - useCollision で AABB 衝突判定を設定し lastEvent で結果を受け取る方法
 *   - CollisionEvent の type('collision' / 'outofbounds') を使った処理の分岐
 *
 * 操作:
 *   ArrowLeft / ArrowRight: 自機を左右に移動
 *   Space: 弾を発射（最大 3 発まで同時に存在できる）
 */

import { useEffect, useCallback, useRef } from 'react'
import { DotDisplay, useGameLoop, useCollision, useSprite } from 'react-dotgame'
import type { SpriteJSON } from 'react-dotgame'

/*
 * DISPLAY — 画面設定（DotDisplay と useCollision の両方に渡す）
 *   useCollision の display 引数は outofbounds 判定（画面外チェック）に使われる
 */
const DISPLAY = { width: 80, height: 120, dotSize: 5 }

const PLAYER_SPEED = 30   // 自機の移動速度（dot/秒）
const BULLET_SPEED = -60  // 弾の速度（dot/秒）、負値 = 上方向
const MAX_BULLETS  = 3    // 同時に存在できる弾の最大数
const ENEMY_COUNT  = 3

const playerJSON: SpriteJSON = {
  width: 7,
  height: 6,
  frames: [{
    pixels: [
      [3, 0, '#00ffff'],
      [2, 1, '#ffffff'], [3, 1, '#00ffff'], [4, 1, '#ffffff'],
      [1, 2, '#ffffff'], [2, 2, '#ffffff'], [3, 2, '#00ffff'], [4, 2, '#ffffff'], [5, 2, '#ffffff'],
      [0, 3, '#88aaff'], [1, 3, '#ffffff'], [2, 3, '#ffffff'], [3, 3, '#ffff00'], [4, 3, '#ffffff'], [5, 3, '#ffffff'], [6, 3, '#88aaff'],
      [2, 4, '#ff4400'], [4, 4, '#ff4400'],
      [2, 5, '#ff2200'], [4, 5, '#ff2200'],
    ],
  }],
  frameRate: 1,
}

const bulletJSON: SpriteJSON = {
  width: 3,
  height: 5,
  frames: [{
    pixels: [
      [1, 0, '#ffff00'],
      [1, 1, '#ffff00'],
      [0, 2, '#ffffff'], [1, 2, '#ffff00'], [2, 2, '#ffffff'],
      [1, 3, '#ffaa00'],
      [1, 4, '#ff6600'],
    ],
  }],
  frameRate: 1,
}

const enemyJSON: SpriteJSON = {
  width: 8,
  height: 5,
  frames: [{
    pixels: [
      [2, 0, '#ff0088'], [3, 0, '#ff0088'], [4, 0, '#ff0088'], [5, 0, '#ff0088'],
      [1, 1, '#ff44aa'], [2, 1, '#ffaaff'], [3, 1, '#ffaaff'], [4, 1, '#ffaaff'], [5, 1, '#ffaaff'], [6, 1, '#ff44aa'],
      [0, 2, '#ff0088'], [1, 2, '#ffaaff'], [2, 2, '#ffffff'], [3, 2, '#ff0088'], [4, 2, '#ff0088'], [5, 2, '#ffffff'], [6, 2, '#ffaaff'], [7, 2, '#ff0088'],
      [0, 3, '#ff0088'], [2, 3, '#ff0088'], [5, 3, '#ff0088'], [7, 3, '#ff0088'],
      [1, 4, '#ff44aa'], [6, 4, '#ff44aa'],
    ],
  }],
  frameRate: 1,
}

export function App() {
  /*
   * useGameLoop(fps) — ゲームループと SceneManager を管理するフック
   *   objects:      DotDisplay に渡す SceneObject[]
   *   addObject:    SceneObjectConfig を受け取りオブジェクトを追加・返す
   *   removeObject: id を指定してシーンからオブジェクトを削除する
   *   scene:        SceneManager への直接参照。毎フレームのロジックや scene.get(id) に使う
   */
  const { objects, addObject, removeObject, scene } = useGameLoop(60)

  const playerSprite = useSprite(playerJSON)
  const bulletSprite = useSprite(bulletJSON)
  const enemySprite  = useSprite(enemyJSON)

  /*
   * キー状態・弾管理を useRef で持つ理由:
   *   setState を使うと毎キー操作で再レンダリングが発生してゲームループが乱れる。
   *   ref はミューテーションしても再レンダリングを起こさず、tick コールバック内から
   *   同期的に読み書きできる。
   */
  const keysRef        = useRef<Set<string>>(new Set())
  const bulletCountRef = useRef(0)
  const activeBulletIds = useRef<Set<string>>(new Set())

  /*
   * useCollision(scene, options) — 衝突判定フック
   *   mode:    'aabb' = 軸並行矩形による高速判定（デフォルト）
   *            'pixel' = ピクセル完全一致判定（より正確だが計算コスト高）
   *   display: 画面サイズ設定。outofbounds 判定（画面外チェック）に使われる
   *   pairs:   省略 → 全オブジェクトの組み合わせを検査
   *            指定 → [idA, idB][] の形で判定ペアを絞れる（効率化）
   *   lastEvent: 最後に発生した CollisionEvent | null
   */
  const { lastEvent } = useCollision(scene, {
    mode: 'aabb',
    display: DISPLAY,
  })

  useEffect(() => {
    addObject({
      id: 'player',
      x: DISPLAY.width / 2 - 3,
      y: DISPLAY.height - 12,
      vx: 0,
      vy: 0,
      sprite: playerSprite,
      z: 10,
    })
    const startVx = [15, -15, 15]
    for (let i = 0; i < ENEMY_COUNT; i++) {
      addObject({
        id: `enemy-${i}`,
        x: 4 + i * 32,
        y: 10,
        vx: startVx[i],
        vy: 0,
        sprite: enemySprite,
        z: 5,
      })
    }
  }, [])

  /*
   * scene.events.on('tick', handler) — 毎フレームのゲームロジックを記述する場所
   *
   * tick は SceneManager.update(dt) の末尾（位置・フレーム更新後）で発火する。
   * ハンドラ内では「今フレームの移動が適用済み」の状態を参照できる。
   *
   * scene.get(id) が返す SceneObject は SceneManager の Map 内のミュータブルな参照。
   * obj.vx = value のように直接書き換えると次フレームの移動量に反映される。
   */
  useEffect(() => {
    const unsub = scene.events.on('tick', () => {
      const player = scene.get('player')
      if (player) {
        let vx = 0
        if (keysRef.current.has('ArrowLeft'))  vx = -PLAYER_SPEED
        if (keysRef.current.has('ArrowRight')) vx = PLAYER_SPEED
        player.vx = vx
        // SceneManager.update() が x += vx*dt を適用済みなので、ここで x を補正する
        player.x = Math.max(0, Math.min(DISPLAY.width - player.sprite.width, player.x))
      }

      for (let i = 0; i < ENEMY_COUNT; i++) {
        const enemy = scene.get(`enemy-${i}`)
        if (!enemy) continue
        if (enemy.x <= 0 || enemy.x + enemy.sprite.width >= DISPLAY.width) {
          enemy.vx *= -1
          enemy.x = Math.max(0, Math.min(DISPLAY.width - enemy.sprite.width, enemy.x))
        }
      }
    })
    return unsub // scene.events.on() の戻り値が unsubscribe 関数
  }, [scene])

  /*
   * lastEvent — useCollision が更新する CollisionEvent | null
   *
   * CollisionEvent の型:
   *   type:      'collision' | 'outofbounds'
   *   a:         イベントを起こした SceneObject
   *   b:         collision 時の相手 SceneObject（outofbounds 時は undefined）
   *   timestamp: イベント発生時刻（performance.now() 基準）
   */
  useEffect(() => {
    if (!lastEvent) return
    if (lastEvent.type === 'outofbounds') {
      const id = lastEvent.a.id
      if (activeBulletIds.current.has(id)) {
        activeBulletIds.current.delete(id)
        removeObject(id)
      }
    }
    if (lastEvent.type === 'collision') {
      const { a, b } = lastEvent
      const bulletId = activeBulletIds.current.has(a.id) ? a.id
                     : b && activeBulletIds.current.has(b.id) ? b.id
                     : null
      const enemyId = a.id.startsWith('enemy-') ? a.id
                    : b?.id.startsWith('enemy-') ? b.id
                    : null
      if (bulletId && enemyId) {
        activeBulletIds.current.delete(bulletId)
        removeObject(bulletId)
        removeObject(enemyId)
      }
    }
  }, [lastEvent])

  /* useCallback でメモ化する理由: addEventListener/removeEventListener のペアで同じ関数参照が必要なため */
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    keysRef.current.add(e.code)
    if (e.code === 'Space') {
      e.preventDefault()
      if (activeBulletIds.current.size >= MAX_BULLETS) return
      const player = scene.get('player')
      if (!player) return
      const id = `bullet-${bulletCountRef.current++}` // 連番で一意な ID を生成
      activeBulletIds.current.add(id)
      addObject({
        id,
        x: player.x + Math.floor(player.sprite.width / 2) - 1,
        y: player.y - 5,
        vx: 0,
        vy: BULLET_SPEED,
        sprite: bulletSprite,
        z: 8,
      })
    }
  }, [scene, addObject, bulletSprite])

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
        shooter — 矢印:移動 / Space:発射
      </h2>
      {/*
       * DotDisplay — objects に useGameLoop の objects をそのまま渡す。
       * 内部の rAF ループが objectsRef.current を毎フレーム参照して描画するため、
       * React state の更新なしに SceneObject の位置変化がリアルタイムで反映される。
       */}
      <DotDisplay
        width={DISPLAY.width}
        height={DISPLAY.height}
        dotSize={DISPLAY.dotSize}
        bgColor="#000011"
        objects={objects}
        style={{ display: 'block', margin: '0 auto', border: '2px solid #333' }}
      />
    </div>
  )
}
