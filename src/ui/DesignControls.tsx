import { ChevronDown, CircleSlash, CodeXml, Pipette, ScanLine } from 'lucide-react'
import type { CSSProperties } from 'react'
import {
  collections, glassColors, glassName, limits, marks, metals, shapes, type Collection, type Design, type Mark, type Metal, type Shape,
} from '../design/model'
import { svgImage } from '../design/svg'

const silhouettes: Record<Shape, string> = {
  bauble: 'M11 5h6v3c0 2 5.4 3.6 6.5 8.9a10 10 0 1 1-19 0C5.6 11.6 11 10 11 8V5Z',
  drop: 'M11 5h6v3c0 1.3 2.7 2.6 4 5.4C24.3 20 20 26 14 30 8 26 3.7 20 7 13.4 8.3 10.6 11 9.3 11 8V5Z',
  fluted: 'M11 5h6v3c0 1.5 4 3 5.4 6.6 1.7 4.6.6 9.7-3 12.1-1.3 1-2.5 1.3-5.4 1.3s-4.1-.3-5.4-1.3c-3.6-2.4-4.7-7.5-3-12.1C7 11 11 9.5 11 8V5Z',
}

function Silhouette({ shape }: { shape: Shape }) {
  return <svg viewBox="0 0 28 33" width="27" height="32" fill="none" aria-hidden="true">
    <path d={silhouettes[shape]} fill="currentColor" fillOpacity=".12" stroke="currentColor" strokeWidth="1.12" />
    {shape === 'fluted' && <path d="M12 8c-1.4 6-5.8 14-1 19m5-19c1.4 6 5.8 14 1 19M14 9v18" stroke="currentColor" strokeWidth=".65" />}
    <path d="M14 2.5V5" stroke="currentColor" strokeLinecap="round" />
  </svg>
}

export function DesignControls({ design, change, editSvg }: {
  design: Design
  change: (patch: Partial<Design>) => void
  editSvg: () => void
}) {
  const finishes = Object.keys(metals) as Metal[]
  const forms = Object.keys(shapes) as Shape[]
  const markOptions: Mark[] = Object.keys(marks) as (keyof typeof marks)[]
  if (design.svg) markOptions.push('custom')
  return (
    <aside className="workbench" aria-label="Ornament design">
      <h1>Design an ornament</h1>

      <fieldset className="form-group collections">
        <legend>Presets</legend>
        <div className="preset-row">
          {(Object.keys(collections) as Collection[]).map(id => {
            const { label, shape, glass, metal, mark } = collections[id]
            const selected = design.shape === shape && design.glass === glass && design.metal === metal && design.mark === mark
            return <button type="button" className="preset" aria-pressed={selected} key={id}
              onClick={() => change({ shape, glass, metal, mark })}>
              <span className="preset-dot" style={{ '--preset': glass } as CSSProperties} />{label}
            </button>
          })}
        </div>
      </fieldset>

      <fieldset className="form-group">
        <legend>Shape</legend>
        <div className="shape-row">
          {forms.map(shape => <button className="shape-tile" type="button" key={shape} aria-pressed={design.shape === shape}
            onClick={() => change({ shape })}>
            <Silhouette shape={shape} /><span>{shapes[shape]}</span>
          </button>)}
        </div>
      </fieldset>

      <fieldset className="form-group materials">
        <legend>Glass colour <span className="current-value">{glassName(design.glass)}</span></legend>
        <div className="swatch-row">
          {glassColors.map(color =>
            <button type="button" className="glass-swatch" title={color.name} aria-label={color.name} key={color.hex}
              aria-pressed={design.glass === color.hex} onClick={() => change({ glass: color.hex })}
              style={{ '--swatch': color.hex } as CSSProperties}><span /></button>)}
          <label className="glass-swatch custom-swatch" title="Custom glass colour"
            data-selected={!glassColors.some(color => color.hex === design.glass)}>
            <span><Pipette size={15} /></span>
            <input type="color" aria-label="Custom glass colour" value={design.glass}
              onChange={event => change({ glass: event.currentTarget.value })} />
          </label>
        </div>
      </fieldset>

      <fieldset className="form-group">
        <legend>Metal fitting</legend>
        <div className="metal-row">
          {finishes.map(metal => <button type="button" className="metal-chip" key={metal} aria-pressed={design.metal === metal}
            onClick={() => change({ metal })}>
            <span className="metal-sample" style={{ '--metal': metals[metal].tone } as CSSProperties} />
            {metals[metal].label}
          </button>)}
        </div>
      </fieldset>

      <section className="form-group engraving-group" aria-labelledby="engraving-heading">
        <div className="group-heading">
          <h2 id="engraving-heading">Engraving</h2>
          <button type="button" className="text-button" onClick={editSvg} aria-haspopup="dialog">
            <CodeXml size={15} /> Edit SVG
          </button>
        </div>
        <div className="mark-row">
          {markOptions.map(mark => {
            const custom = mark === 'custom'
            const text = custom ? 'Custom' : marks[mark].label
            const source = custom ? design.svg : marks[mark].source
            return <button type="button" className="mark-tile" key={mark} aria-pressed={design.mark === mark}
              title={text} onClick={() => change({ mark })}>
              {mark === 'none' ? <CircleSlash size={20} /> :
                custom ? <ScanLine size={22} /> :
                <span className="mark-sample" style={{ maskImage: 'url("' + svgImage(source) + '")' }} />}
              <span>{text}</span>
            </button>
          })}
        </div>
      </section>

      <details className="gift-fields">
        <summary>Gift message<ChevronDown size={16} /></summary>
        <div className="message-fields">
          <div className="message-field">
            <label htmlFor="gift-recipient">Recipient</label>
            <input id="gift-recipient" value={design.recipient} maxLength={limits.recipient} placeholder="Optional"
              onChange={event => change({ recipient: event.currentTarget.value })} />
          </div>
          <div className="message-field">
            <label htmlFor="gift-message">Message</label>
            <textarea id="gift-message" rows={3} value={design.message} maxLength={limits.message} placeholder="Write a New Year greeting"
              onChange={event => change({ message: event.currentTarget.value })} />
          </div>
        </div>
      </details>
    </aside>
  )
}
