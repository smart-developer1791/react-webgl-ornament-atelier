import { normalise, type Design } from './model'

const maximumEncoded = 18_000
const maximumDecoded = 100_000
export const giftPrefix = '#gift='

function encode(bytes: Uint8Array) {
  let binary = ''
  for (const chunk of bytes) binary += String.fromCharCode(chunk)
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
}

function decode(text: string) {
  return Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), character => character.charCodeAt(0))
}

async function limitStream(stream: ReadableStream<Uint8Array<ArrayBufferLike>>) {
  const reader = stream.getReader()
  const decoder = new TextDecoder()
  let size = 0
  let result = ''
  for (;;) {
    const chunk = await reader.read()
    if (chunk.done) return result + decoder.decode()
    size += chunk.value.byteLength
    if (size > maximumDecoded) {
      await reader.cancel()
      throw new Error('The gift link is too large.')
    }
    result += decoder.decode(chunk.value, { stream: true })
  }
}

export async function makeGiftLink(draft: Design) {
  const design = normalise({ ...draft, svg: draft.mark === 'custom' ? draft.svg : '' })
  const data = new TextEncoder().encode(JSON.stringify(design))
  let mode = 'r'
  let bytes = data as Uint8Array<ArrayBufferLike>
  if (typeof CompressionStream === 'function') {
    const compressed = new Blob([data]).stream().pipeThrough(new CompressionStream('deflate'))
    bytes = new Uint8Array(await new Response(compressed).arrayBuffer())
    mode = 'z'
  }
  const token = encode(bytes)
  if (token.length > maximumEncoded) throw new Error('This engraving is too complex to fit in a gift link. Try a simpler SVG.')
  const url = new URL(location.href)
  url.search = ''
  url.hash = giftPrefix + '1' + mode + '.' + token
  return url.href
}

export async function openGift(hash: string) {
  const match = /^#gift=1([rz])\.([\w-]+)$/.exec(hash)
  if (!match || match[2].length > maximumEncoded) throw new Error('This gift link is incomplete.')
  const buffer = decode(match[2])
  const source = match[1] === 'r' ? new TextDecoder().decode(buffer) :
    await limitStream(new Blob([buffer]).stream().pipeThrough(new DecompressionStream('deflate')))
  const parsed: unknown = JSON.parse(source)
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('This gift link is incomplete.')
  return normalise(parsed)
}
