import { useRef, useEffect } from 'react'
import type { CSSProperties } from 'react'
import type { SceneObject } from '../types/index'
import { CanvasRenderer } from '../renderer/CanvasRenderer'

interface DotDisplayProps {
  width: number
  height: number
  dotSize?: number
  bgColor?: string
  objects: SceneObject[]
  className?: string
  style?: CSSProperties
}

export function DotDisplay({
  width,
  height,
  dotSize = 4,
  bgColor = '#000000',
  objects,
  className,
  style,
}: DotDisplayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rendererRef = useRef<CanvasRenderer | null>(null)
  const objectsRef = useRef<SceneObject[]>(objects)

  objectsRef.current = objects

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    rendererRef.current = new CanvasRenderer(canvas, { width, height, dotSize, bgColor })
  }, [width, height, dotSize, bgColor])

  useEffect(() => {
    let rafId: number
    const renderLoop = () => {
      rendererRef.current?.render(objectsRef.current)
      rafId = requestAnimationFrame(renderLoop)
    }
    rafId = requestAnimationFrame(renderLoop)
    return () => cancelAnimationFrame(rafId)
  }, [])

  return (
    <canvas
      ref={canvasRef}
      width={width * dotSize}
      height={height * dotSize}
      className={className}
      style={style}
    />
  )
}
