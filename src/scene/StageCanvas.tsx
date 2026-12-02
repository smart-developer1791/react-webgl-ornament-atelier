import { useEffect, useRef } from 'react'
import type { Ornament } from '../design/model'
import { mountStage } from './stage'

export type StageMode = 'loading' | 'webgl' | 'still'

export default function StageCanvas({ ornament, resetCount, mode, onMode }: {
  ornament: Ornament
  resetCount: number
  mode: StageMode
  onMode: (mode: StageMode) => void
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const live = useRef<ReturnType<typeof mountStage>>(null)
  const latest = useRef(ornament)

  useEffect(() => {
    latest.current = ornament
    live.current?.update(ornament)
  }, [ornament])

  useEffect(() => { live.current?.reset() }, [resetCount])

  useEffect(() => {
    const surface = canvas.current
    if (!surface) return
    const load = () => {
      try {
        live.current = mountStage(surface, latest.current, () => onMode('webgl'))
      } catch (error) {
        console.warn('The 3D ornament could not be rendered.', error)
      }
      if (!live.current) onMode('still')
    }
    const lost = (event: Event) => {
      event.preventDefault()
      live.current?.dispose()
      live.current = null
      onMode('still')
    }
    surface.addEventListener('webglcontextlost', lost)
    surface.addEventListener('webglcontextrestored', load)
    load()
    return () => {
      surface.removeEventListener('webglcontextlost', lost)
      surface.removeEventListener('webglcontextrestored', load)
      live.current?.dispose()
      live.current = null
    }
  }, [onMode])

  return <canvas className="ornament-canvas" ref={canvas} tabIndex={mode === 'webgl' ? 0 : undefined}
    aria-label="Rotate the glass ornament" aria-describedby="view-instructions" aria-hidden={mode !== 'webgl'} />
}
