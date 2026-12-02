import { Hand, Lightbulb, LightbulbOff, RotateCcw } from 'lucide-react'
import { lazy, Suspense, useState, type CSSProperties } from 'react'
import { engraving, glassName, metals, shapes, type Ornament } from '../design/model'
import { svgImage } from '../design/svg'
import type { StageMode } from '../scene/StageCanvas'

const StageCanvas = lazy(() => import('../scene/StageCanvas'))

export function Viewport({ ornament, onLights }: { ornament: Ornament; onLights: () => void }) {
  const [mode, setMode] = useState<StageMode>('loading')
  const [resetCount, reset] = useState(0)
  const description = glassName(ornament.glass) + ' · ' + shapes[ornament.shape] + ' · ' + metals[ornament.metal].label
  const mark = engraving(ornament)

  return (
    <section className="viewport" aria-label="Ornament preview" data-mode={mode} data-lights={ornament.lights}>
      {mode !== 'webgl' &&
        <div className="still" aria-hidden={mode === 'loading'} role="img" aria-label={description}
          style={{ '--glass': ornament.glass, '--metal': metals[ornament.metal].tone } as CSSProperties}>
          <div className="still-string" />
          <div className="still-cap"><i /></div>
          <div className="still-glass" data-shape={ornament.shape}>
            {mark && <div className="still-mark" style={{ maskImage: 'url("' + svgImage(mark) + '")' }} />}
          </div>
        </div>}
      <Suspense fallback={null}><StageCanvas ornament={ornament} mode={mode} onMode={setMode} resetCount={resetCount} /></Suspense>
      <div className="viewport-top">
        <button type="button" className="glass-button" onClick={onLights} aria-pressed={ornament.lights} aria-label="Garland lights">
          {ornament.lights ? <Lightbulb size={16} /> : <LightbulbOff size={16} />}
          Garland {ornament.lights ? 'on' : 'off'}
        </button>
      </div>
      <div className="viewport-bottom">
        <div><p className="glass-caption">{description}</p>
          <p className="view-instructions" id="view-instructions">
            {mode === 'webgl' && <><Hand size={14} />Drag to rotate<span className="visually-hidden"> or focus the ornament and use the arrow keys.</span></>}
            {mode === 'loading' && <span role="status">Preparing the glass…</span>}
            {mode === 'still' && 'Still preview'}
          </p>
        </div>
        {mode === 'webgl' && <button type="button" className="glass-button view-reset" onClick={() => reset(count => count + 1)}>
          <RotateCcw size={15} /> <span>Reset view</span>
        </button>}
      </div>
    </section>
  )
}
