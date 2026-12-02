const svgNamespace = 'http://www.w3.org/2000/svg'
const shapes = new Set(['path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon'])
const containers = new Set(['svg', 'g', 'defs', 'clipPath', 'mask', 'linearGradient', 'radialGradient', 'stop', 'title', 'desc'])
const attributes = new Set(`
  viewBox preserveAspectRatio id d points x y cx cy r rx ry x1 y1 x2 y2 dx dy fx fy fr width height transform
  fill fill-opacity fill-rule stroke stroke-width stroke-linecap stroke-linejoin stroke-miterlimit stroke-dasharray
  stroke-dashoffset stroke-opacity color opacity clip-path clip-rule clipPathUnits mask maskUnits maskContentUnits
  gradientUnits gradientTransform spreadMethod offset stop-color stop-opacity vector-effect
`.trim().split(/\s+/))
const localPaint = /^url\(\s*#[\w:.-]+\s*\)$/i
const viewBoxNumber = /[\s,]+/
export const maxSvgSize = 32_000

function safeAttribute(name: string, value: string) {
  return attributes.has(name) && (!/url\s*\(/i.test(value) || localPaint.test(value))
}

/** Rebuild the image as a self-contained vector document before decoding or sharing it. */
export function cleanSvg(source: string) {
  if (!source.trim() || source.length > maxSvgSize) throw new Error('Choose an SVG under 32 KB.')
  const parsed = new DOMParser().parseFromString(source.trim(), 'image/svg+xml')
  const root = parsed.documentElement
  if (parsed.doctype || root.localName !== 'svg' || root.namespaceURI !== svgNamespace) {
    throw new Error('Enter a valid SVG document with an <svg> root.')
  }

  root.querySelectorAll('script, style, metadata').forEach(element => element.remove())
  const all = [root, ...root.querySelectorAll('*')]
  if (all.length > 540 || !all.some(element => shapes.has(element.localName))) {
    throw new Error('Use a vector drawing with at most 540 elements.')
  }

  const box = root.getAttribute('viewBox')?.trim().split(viewBoxNumber).map(Number)
  const size = (key: string) => {
    const value = root.getAttribute(key)
    return value && /^\d+(?:\.\d+)?(?:px)?$/i.test(value) ? Number.parseFloat(value) : 160
  }
  const dimensions = box ?? [0, 0, size('width'), size('height')]
  if (dimensions.length !== 4 || !dimensions.every(Number.isFinite) || dimensions[2] <= 0 || dimensions[3] <= 0 ||
      Math.max(dimensions[2] / dimensions[3], dimensions[3] / dimensions[2]) > 32) {
    throw new Error('Use a viewBox with positive dimensions and an aspect ratio up to 32:1.')
  }

  for (const node of all) {
    if (node.namespaceURI !== svgNamespace || (!shapes.has(node.localName) && !containers.has(node.localName))) {
      throw new Error('Use vector paths and shapes. Expand text, linked artwork, and embedded images to paths.')
    }
    const rules = node.getAttribute('style')?.split(';') ?? []
    for (const attr of [...node.attributes]) {
      if (attr.namespaceURI || !safeAttribute(attr.name, attr.value)) node.removeAttributeNode(attr)
    }
    for (const rule of rules) {
      const divider = rule.indexOf(':')
      if (divider < 0) continue
      const name = rule.slice(0, divider).trim()
      const value = rule.slice(divider + 1).trim()
      if (safeAttribute(name, value)) node.setAttribute(name, value)
    }
  }

  const [, , width, height] = dimensions
  const scale = 480 / Math.max(width, height)
  root.setAttribute('viewBox', dimensions.join(' '))
  root.setAttribute('width', String(Math.max(1, Math.round(width * scale))))
  root.setAttribute('height', String(Math.max(1, Math.round(height * scale))))
  const result = new XMLSerializer().serializeToString(root)
  if (result.length > maxSvgSize) throw new Error('Choose an SVG under 32 KB.')
  return result
}

export const svgImage = (source: string) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(source)
