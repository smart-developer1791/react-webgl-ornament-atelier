import { Download, FileUp, X } from 'lucide-react'
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { marks } from '../design/model'
import { cleanSvg, maxSvgSize, svgImage } from '../design/svg'

const templates = ['snowflake', 'star', 'sprig'] as const

function validate(source: string) {
  try {
    return { clean: cleanSvg(source), error: '' }
  } catch (error) {
    return { clean: '', error: error instanceof Error ? error.message : 'The engraving could not be read.' }
  }
}

export default function SvgEditor({ initial, save, close }: {
  initial: string
  save: (source: string) => void
  close: () => void
}) {
  const modal = useRef<HTMLDialogElement>(null)
  const [source, setSource] = useState(initial || marks.snowflake.source)
  const [problem, setProblem] = useState('')
  const [changed, setChanged] = useState(false)
  const deferred = useDeferredValue(source)
  const latest = useMemo(() => validate(deferred), [deferred])

  useEffect(() => {
    const dialog = modal.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  function change(value: string) {
    setSource(value)
    setChanged(true)
    setProblem('')
  }

  async function upload(file?: File) {
    if (!file) return
    if (file.size > maxSvgSize) {
      setProblem('Choose an SVG under 32 KB.')
      return
    }
    try {
      change(await file.text())
    } catch {
      setProblem('The file could not be read.')
    }
  }

  function useSource(action: (source: string) => void) {
    const result = validate(source)
    if (result.clean) action(result.clean)
    else setProblem(result.error)
  }

  function download(content: string) {
    const file = URL.createObjectURL(new Blob([content], { type: 'image/svg+xml' }))
    const link = document.createElement('a')
    link.href = file
    link.download = 'ornament-engraving.svg'
    link.click()
    setTimeout(() => URL.revokeObjectURL(file), 1000)
  }

  return <dialog className="svg-editor" ref={modal} aria-labelledby="svg-heading" onCancel={close}
    onClick={event => { if (event.target === event.currentTarget) close() }}>
    <div className="editor-inner">
      <header className="editor-header">
        <h2 id="svg-heading">Engraving SVG</h2>
        <button type="button" className="icon-button" aria-label="Close SVG editor" onClick={close}><X size={19} /></button>
      </header>
      <div className="editor-tools">
        <select aria-label="Load a template" value="" onChange={event => {
          const template = templates.find(key => key === event.currentTarget.value)
          if (template) change(marks[template].source)
        }}>
          <option value="" disabled>Load a template</option>
          {templates.map(key => <option key={key} value={key}>{marks[key].label}</option>)}
        </select>
        <label className="button upload-button"><FileUp size={16} /> Upload SVG
          <input type="file" accept=".svg,image/svg+xml" aria-label="Upload SVG" onChange={event => {
            void upload(event.currentTarget.files?.[0])
            event.currentTarget.value = ''
          }} />
        </label>
      </div>
      <div className="editor-columns">
        <div className="svg-code">
          <label htmlFor="svg-source">SVG source</label>
          <textarea id="svg-source" spellCheck={false} value={source} onChange={event => change(event.currentTarget.value)} rows={12}
            maxLength={maxSvgSize + 1} />
        </div>
        <div className="engraving-preview" aria-label="Engraving preview">
          {latest.clean && <div className="preview-ink" style={{ maskImage: 'url("' + svgImage(latest.clean) + '")' }} />}
        </div>
      </div>
      {(problem || (changed && latest.error)) && <p className="error" role="alert">{problem || latest.error}</p>}
      <footer className="editor-actions">
        <button type="button" className="button" onClick={() => useSource(download)} disabled={!latest.clean}>
          <Download size={16} /> Download SVG
        </button>
        <button type="button" className="button primary" onClick={() => useSource(save)} disabled={!latest.clean}>Apply engraving</button>
      </footer>
    </div>
  </dialog>
}
