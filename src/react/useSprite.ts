import { useMemo } from 'react'
import type { Sprite, SpriteJSON } from '../types/index'
import { parseSpriteJSON } from '../sprite/SpriteParser'

export function useSprite(json: SpriteJSON): Sprite {
  return useMemo(() => parseSpriteJSON(json), [json])
}
