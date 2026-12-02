import * as THREE from 'three'
import { metals, type Ornament, type Shape } from '../design/model'
import { svgImage } from '../design/svg'

type Ring = [height: number, radius: number]
const profiles: Record<Shape, Ring[]> = {
  bauble: [
    [-1.315, 0], [-1.294, .234], [-1.21, .49], [-1.067, .768], [-.816, 1.036], [-.51, 1.224],
    [-.19, 1.314], [.14, 1.322], [.47, 1.237], [.755, 1.075], [.997, .838], [1.178, .546],
    [1.27, .326], [1.315, .271], [1.422, .267],
  ],
  drop: [
    [-1.617, 0], [-1.576, .133], [-1.423, .348], [-1.235, .554], [-.961, .773], [-.66, .941],
    [-.32, 1.04], [.02, 1.063], [.35, 1.013], [.65, .875], [.903, .664], [1.09, .491],
    [1.24, .312], [1.32, .27], [1.422, .267],
  ],
  fluted: [
    [-1.404, 0], [-1.364, .284], [-1.272, .545], [-1.12, .776], [-.877, .988], [-.632, 1.149],
    [-.32, 1.241], [0, 1.258], [.327, 1.185], [.62, 1.018], [.867, .815], [1.062, .594],
    [1.223, .36], [1.318, .27], [1.422, .267],
  ],
}

function radius(profile: Ring[], y: number) {
  let index = 0
  while (index < profile.length - 2 && y > profile[index + 1][0]) index++
  const [y0, r0] = profile[index]
  const [y1, r1] = profile[index + 1]
  const [previousY, previousRadius] = profile[Math.max(0, index - 1)]
  const [nextY, nextRadius] = profile[Math.min(profile.length - 1, index + 2)]
  const distance = y1 - y0
  const fraction = THREE.MathUtils.clamp((y - y0) / distance, 0, 1)
  const t2 = fraction * fraction
  const t3 = t2 * fraction
  return Math.max(0, (2 * t3 - 3 * t2 + 1) * r0 + (t3 - 2 * t2 + fraction) * distance * (r1 - previousRadius) / (y1 - previousY) +
    (-2 * t3 + 3 * t2) * r1 + (t3 - t2) * distance * (nextRadius - r0) / (nextY - y0))
}

function surface(shape: Shape, engraving: boolean) {
  const profile = profiles[shape]
  const detail = shape === 'fluted'
  const segments = engraving ? 62 : detail ? 160 : 92
  const rows = engraving ? 36 : 66
  const first = engraving ? -.72 : profile[0][0]
  const last = engraving ? .79 : profile.at(-1)![0]
  const arc = engraving ? (shape === 'drop' ? .70 : .63) : Math.PI
  const columns = segments + 1
  const positions: number[] = []
  const texcoords: number[] = []
  const triangles: number[] = []
  for (let row = 0; row <= rows; row++) {
    const v = row / rows
    const y = THREE.MathUtils.lerp(first, last, v)
    const r = radius(profile, y)
    const lobes = detail ? THREE.MathUtils.smoothstep(r, .26, 1.05) * .073 : 0
    for (let column = 0; column <= segments; column++) {
      const u = column / segments
      const angle = THREE.MathUtils.lerp(-arc, arc, u)
      const crossSection = r * (1 + lobes * Math.cos(angle * 10) + .0032 * Math.cos(angle * 3)) + (engraving ? .007 : 0)
      positions.push(crossSection * Math.sin(angle), y, crossSection * Math.cos(angle))
      texcoords.push(u, v)
      if (column === segments || row === rows) continue
      const index = row * columns + column
      triangles.push(index, index + 1, index + columns, index + 1, index + columns + 1, index + columns)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(texcoords, 2))
  geometry.setIndex(triangles)
  geometry.computeVertexNormals()
  if (!engraving) {
    const normal = geometry.attributes.normal
    const average = new THREE.Vector3()
    for (let row = 0; row <= rows; row++) {
      const a = row * columns
      const b = a + segments
      average.set(normal.getX(a) + normal.getX(b), normal.getY(a) + normal.getY(b), normal.getZ(a) + normal.getZ(b)).normalize()
      normal.setXYZ(a, average.x, average.y, average.z)
      normal.setXYZ(b, average.x, average.y, average.z)
    }
  }
  return geometry
}

function brushedMetal() {
  const pixels = new Uint8Array(256 * 128 * 4)
  for (let y = 0; y < 128; y++) {
    for (let x = 0; x < 256; x++) {
      const texel = (y * 256 + x) * 4
      const grain = 170 + 29 * Math.cos(x * 1.412) + 21 * Math.sin(x * .357 + Math.sin(y * .37) * .16)
      pixels[texel] = pixels[texel + 1] = pixels[texel + 2] = grain
      pixels[texel + 3] = 255
    }
  }
  const texture = new THREE.DataTexture(pixels, 256, 128)
  texture.generateMipmaps = true
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.magFilter = THREE.LinearFilter
  texture.needsUpdate = true
  return texture
}

function fittings(material: THREE.MeshStandardMaterial) {
  const group = new THREE.Group()
  const cap = new THREE.LatheGeometry([
    [.216, 1.331], [.285, 1.342], [.303, 1.388], [.301, 1.424], [.292, 1.463], [.285, 1.531], [.277, 1.584],
    [.249, 1.617], [.221, 1.63], [.122, 1.635], [.103, 1.665], [0, 1.665],
  ].map(([r, y]) => new THREE.Vector2(r, y)), 160)
  const capPoints = cap.attributes.position
  for (let i = 0; i < capPoints.count; i++) {
    const x = capPoints.getX(i)
    const y = capPoints.getY(i)
    const z = capPoints.getZ(i)
    const angle = Math.atan2(x, z)
    const ridge = Math.cos(angle * 24)
    const knurl = 1 + .039 * ridge * THREE.MathUtils.smoothstep(y, 1.34, 1.41) * (1 - THREE.MathUtils.smoothstep(y, 1.57, 1.625))
    capPoints.setX(i, x * knurl)
    capPoints.setZ(i, z * knurl)
    capPoints.setY(i, y - Math.max(0, ridge) * .023 * (1 - THREE.MathUtils.smoothstep(y, 1.345, 1.402)))
  }
  cap.computeVertexNormals()
  group.add(new THREE.Mesh(cap, material))
  for (const [y, size] of [[1.389, .296], [1.574, .269]]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(size, .011, 8, 78), material)
    rim.rotation.x = Math.PI / 2
    rim.position.y = y
    group.add(rim)
  }
  const eye = new THREE.Mesh(new THREE.TorusGeometry(.120, .020, 12, 55), material)
  eye.position.y = 1.759
  eye.scale.x = .80
  group.add(eye)
  return group
}

export const pivotHeight = 1.881
export function glassOrnament(invalidate: () => void) {
  const rotor = new THREE.Group()
  const body = new THREE.Group()
  body.position.y = -pivotHeight
  rotor.add(body)
  rotor.position.y = pivotHeight

  const enamel = new THREE.MeshPhysicalMaterial({
    roughness: .111,
    metalness: 0,
    transmission: .875,
    thickness: 1.29,
    ior: 1.48,
    attenuationDistance: 2.25,
    clearcoat: .63,
    clearcoatRoughness: .064,
    envMapIntensity: 1.39,
  })
  const grain = brushedMetal()
  const metal = new THREE.MeshStandardMaterial({
    metalness: .92, roughness: .62, roughnessMap: grain, envMapIntensity: 1.1,
  })
  const support = fittings(metal)
  const glass = new THREE.Mesh(new THREE.BufferGeometry(), enamel)
  const frosted = document.createElement('canvas')
  frosted.width = frosted.height = 512
  const image = frosted.getContext('2d')!
  const frostMap = new THREE.CanvasTexture(frosted)
  frostMap.colorSpace = THREE.SRGBColorSpace
  frostMap.anisotropy = 4
  const frost = new THREE.MeshPhysicalMaterial({
    color: '#fff1d9', map: frostMap, roughness: .51, metalness: .22, transparent: true, opacity: .93, depthWrite: false, alphaTest: .016,
  })
  const stamp = new THREE.Mesh(new THREE.BufferGeometry(), frost)
  stamp.visible = false
  stamp.renderOrder = 4
  body.add(glass, stamp, support)
  let shape: Shape | undefined
  let artwork = ''
  let version = 0
  let ready = true

  function update(design: Ornament, source: string) {
    if (shape !== design.shape) {
      shape = design.shape
      glass.geometry.dispose()
      stamp.geometry.dispose()
      glass.geometry = surface(shape, false)
      stamp.geometry = surface(shape, true)
    }
    const tint = new THREE.Color(design.glass)
    enamel.color.copy(tint).lerp(new THREE.Color('#effaf5'), .105)
    enamel.attenuationColor.copy(tint).lerp(new THREE.Color('#dfeee5'), .12)
    enamel.emissive.copy(tint)
    enamel.emissiveIntensity = .024
    metal.color.set(metals[design.metal].color)
    frost.color.set(design.metal === 'silver' ? '#e4f2ff' : '#ffebc1')
    if (source === artwork) return
    artwork = source
    stamp.visible = false
    const request = ++version
    ready = !source
    if (!source) return
    const vector = new Image()
    vector.onload = () => {
      if (request !== version) return
      image.clearRect(0, 0, 512, 512)
      const scale = 330 / Math.max(vector.naturalWidth, vector.naturalHeight)
      const width = vector.naturalWidth * scale
      const height = vector.naturalHeight * scale
      image.drawImage(vector, (512 - width) * .5, (512 - height) * .50, width, height)
      image.globalCompositeOperation = 'source-in'
      image.fillStyle = '#fff'
      image.fillRect(0, 0, 512, 512)
      image.globalCompositeOperation = 'source-over'
      frostMap.needsUpdate = true
      stamp.visible = true
      ready = true
      invalidate()
    }
    vector.onerror = () => {
      if (request !== version) return
      ready = true
      invalidate()
    }
    vector.src = svgImage(source)
  }

  return {
    rotor,
    ready: () => ready,
    update,
    dispose() {
      version++
      glass.geometry.dispose()
      stamp.geometry.dispose()
      support.traverse(object => {
        if (object instanceof THREE.Mesh) object.geometry.dispose()
      })
      enamel.dispose()
      frost.dispose()
      metal.dispose()
      frostMap.dispose()
      grain.dispose()
    },
  }
}
