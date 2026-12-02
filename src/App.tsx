import { Check, Gift, Link2, RotateCcw } from 'lucide-react'
import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { defaultMessage, defaults, engraving, readDraft, saveDraft, type Design } from './design/model'
import { giftPrefix, makeGiftLink, openGift } from './design/gift'
import { DesignControls } from './ui/DesignControls'
import { Viewport } from './ui/Viewport'

const SvgEditor = lazy(() => import('./ui/SvgEditor'))
type GiftState = 'studio' | 'loading' | 'invalid' | Design
type CopyState = { status: 'ready' | 'busy' | 'done' } | { status: 'manual' | 'error'; text: string }

export default function App() {
  const [gift, setGift] = useState<GiftState>(() => location.hash.startsWith(giftPrefix) ? 'loading' : 'studio')
  const [giftLights, setGiftLights] = useState<boolean>()
  const [draft, setDraft] = useState(readDraft)
  const [copy, setCopy] = useState<CopyState>({ status: 'ready' })
  const [editor, setEditor] = useState(false)

  useEffect(() => {
    let version = 0
    function visit() {
      const request = ++version
      const url = location.hash
      setGiftLights(undefined)
      if (!url.startsWith(giftPrefix)) {
        setGift('studio')
        return
      }
      setGift('loading')
      void openGift(url).then(
        design => { if (version === request) setGift(design) },
        () => { if (version === request) setGift('invalid') },
      )
    }
    visit()
    window.addEventListener('hashchange', visit)
    return () => {
      version++
      window.removeEventListener('hashchange', visit)
    }
  }, [])

  useEffect(() => { if (gift === 'studio') saveDraft(draft) }, [draft, gift])

  const recipient = typeof gift === 'object'
  const design = recipient ? gift : draft
  const { shape, glass, metal, mark, svg } = design
  const lights = recipient ? giftLights ?? design.lights : design.lights
  const ornament = useMemo(() => ({ shape, glass, metal, mark, svg, lights }), [shape, glass, metal, mark, svg, lights])

  function change(patch: Partial<Design>) {
    setDraft(current => ({ ...current, ...patch }))
    setCopy({ status: 'ready' })
  }

  async function share() {
    setCopy({ status: 'busy' })
    let link: string
    try {
      link = await makeGiftLink(draft)
    } catch (error) {
      setCopy({ status: 'error', text: error instanceof Error ? error.message : 'The gift link could not be created.' })
      return
    }

    try {
      await navigator.clipboard.writeText(link)
      setCopy({ status: 'done' })
    } catch {
      setCopy({ status: 'manual', text: link })
    }
  }

  return (
    <div className="page">
      <header className="masthead">
        <a className="wordmark" aria-label="Ornament Atelier home" href={location.pathname}>
          <img src="/atelier.svg" width="42" height="42" alt="" />
          <span>Ornament Atelier</span>
        </a>
        {gift === 'studio' && <nav className="header-actions" aria-label="Workshop actions">
          <button type="button" className="button quiet reset-design" aria-label="Reset design" onClick={() => change({
            shape: defaults.shape, glass: defaults.glass, metal: defaults.metal, mark: defaults.mark, lights: defaults.lights,
          })}><RotateCcw size={15} /> <span>Reset design</span></button>
          <button type="button" className="button primary" onClick={() => void share()} disabled={copy.status === 'busy'}>
            {copy.status === 'done' ? <Check size={17} /> : <Link2 size={17} />}
            {copy.status === 'busy' ? 'Creating link…' : copy.status === 'done' ? 'Link copied' : 'Copy gift link'}
          </button>
          <span className="visually-hidden" role="status">{copy.status === 'done' ? 'Gift link copied.' : ''}</span>
        </nav>}
        {recipient && <a className="button" href={location.pathname}><Gift size={16} /> Make an ornament</a>}
      </header>

      {gift === 'loading' ? <main className="empty-state" aria-busy="true"><p role="status">Opening your gift…</p></main> :
        gift === 'invalid' ? <main className="empty-state"><h1>Gift link incomplete</h1>
          <p>Ask the sender for the complete link, or open the workshop.</p>
          <a className="button primary" href={location.pathname}>Open the workshop</a>
        </main> :
        <>
          {copy.status === 'manual' && !recipient && <div className="share-state">
            <label>Gift link<input value={copy.text} readOnly autoFocus onFocus={event => event.currentTarget.select()} /></label>
          </div>}
          {copy.status === 'error' && !recipient && <p className="share-state error" role="alert">{copy.text}</p>}
          <main className={'layout' + (recipient ? ' gift-layout' : '')}>
            <Viewport ornament={ornament} onLights={() => {
              if (recipient) setGiftLights(!ornament.lights)
              else change({ lights: !ornament.lights })
            }} />
            {recipient ? <article className="gift-card">
              <Gift className="gift-icon" size={28} strokeWidth={1.25} />
              <h1>{design.recipient ? 'For ' + design.recipient : 'A winter keepsake'}</h1>
              <p>{design.message || defaultMessage}</p>
            </article> : <DesignControls design={draft} change={change} editSvg={() => setEditor(true)} />}
          </main>
        </>}

      {gift === 'studio' && editor && <Suspense fallback={null}>
        <SvgEditor initial={engraving(draft)} close={() => setEditor(false)} save={svg => {
          change({ mark: 'custom', svg })
          setEditor(false)
        }} />
      </Suspense>}
    </div>
  )
}
