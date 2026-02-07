import { useEffect, useMemo, useRef, useState } from 'react'

type CanvasGridProps = {
  mazeArray: number[][] | null
  rewardArray: number[][] | null
  startPosition: [number, number] | null
}

const colors = {
  wall: '#1c232b',
  floor: '#f1f4f8',
  reward: '#f7b955',
  start: '#52b4ff',
  grid: 'rgba(28,35,43,0.08)',
}

function CanvasGrid({ mazeArray, rewardArray, startPosition }: CanvasGridProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [size, setSize] = useState(280)

  const dims = useMemo(() => {
    const rows = mazeArray?.length ?? 0
    const cols = mazeArray?.[0]?.length ?? 0
    return { rows, cols }
  }, [mazeArray])

  useEffect(() => {
    if (!containerRef.current) return
    const observer = new ResizeObserver((entries) => {
      const rect = entries[0].contentRect
      const next = Math.max(220, Math.floor(rect.width))
      setSize(next)
    })
    observer.observe(containerRef.current)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const context = canvas.getContext('2d')
    if (!context) return

    const pixelRatio = window.devicePixelRatio || 1
    canvas.width = size * pixelRatio
    canvas.height = size * pixelRatio
    canvas.style.width = `${size}px`
    canvas.style.height = `${size}px`
    context.scale(pixelRatio, pixelRatio)
    context.clearRect(0, 0, size, size)

    if (!mazeArray || dims.rows === 0 || dims.cols === 0) {
      context.fillStyle = '#f5f7fb'
      context.fillRect(0, 0, size, size)
      context.fillStyle = '#7a8594'
      context.font = '600 14px "Space Grotesk", sans-serif'
      context.textAlign = 'center'
      context.fillText('Generate a maze to begin', size / 2, size / 2)
      return
    }

    const cellSize = size / Math.max(dims.rows, dims.cols)

    for (let row = 0; row < dims.rows; row += 1) {
      for (let col = 0; col < dims.cols; col += 1) {
        const value = mazeArray[row][col]
        context.fillStyle = value === 0 ? colors.wall : colors.floor
        context.fillRect(col * cellSize, row * cellSize, cellSize, cellSize)
      }
    }

    if (rewardArray) {
      for (let row = 0; row < dims.rows; row += 1) {
        for (let col = 0; col < dims.cols; col += 1) {
          if (rewardArray[row]?.[col] > 0) {
            const cx = col * cellSize + cellSize / 2
            const cy = row * cellSize + cellSize / 2
            context.fillStyle = colors.reward
            context.beginPath()
            context.arc(cx, cy, cellSize * 0.26, 0, Math.PI * 2)
            context.fill()
          }
        }
      }
    }

    if (startPosition) {
      const [row, col] = startPosition
      const cx = col * cellSize + cellSize / 2
      const cy = row * cellSize + cellSize / 2
      context.strokeStyle = colors.start
      context.lineWidth = Math.max(2, cellSize * 0.12)
      context.beginPath()
      context.arc(cx, cy, cellSize * 0.3, 0, Math.PI * 2)
      context.stroke()
    }

    context.strokeStyle = colors.grid
    context.lineWidth = 1
    for (let row = 0; row <= dims.rows; row += 1) {
      context.beginPath()
      context.moveTo(0, row * cellSize)
      context.lineTo(size, row * cellSize)
      context.stroke()
    }
    for (let col = 0; col <= dims.cols; col += 1) {
      context.beginPath()
      context.moveTo(col * cellSize, 0)
      context.lineTo(col * cellSize, size)
      context.stroke()
    }
  }, [mazeArray, rewardArray, startPosition, size, dims.rows, dims.cols])

  return (
    <div className="canvas-shell" ref={containerRef}>
      <canvas ref={canvasRef} />
    </div>
  )
}

export default CanvasGrid
