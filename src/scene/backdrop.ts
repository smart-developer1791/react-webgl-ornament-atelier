import * as THREE from 'three'

const screenVertex = /* glsl */ `
  varying vec2 area;
  void main() {
    area = uv;
    gl_Position = vec4(position.xy, .9998, 1.0);
  }
`

const garlandFragment = /* glsl */ `
  varying vec2 area;
  vec3 lamp(vec2 p, vec2 at, float size, float power, vec3 colour) {
    vec2 delta = (p - at) * vec2(1.44, 1.0);
    float radius = length(delta);
    float halo = exp(-pow(radius / (size * 3.8), 1.5)) * 0.17;
    float glass = (1.0 - smoothstep(size * .30, size * 1.26, radius)) * .75;
    float core = exp(-pow(radius / (size * .39), 2.0)) * 2.16;
    return (halo + glass + core) * power * colour;
  }

  void main() {
    vec2 uv = area;
    vec3 gold = vec3(1.0, .56, .255);
    vec3 honey = vec3(1.0, .73, .438);
    vec3 light = vec3(0.0);

    light += lamp(uv, vec2(.064, .803), .0082, .61, gold);
    light += lamp(uv, vec2(.140, .705), .0148, .87, honey);
    light += lamp(uv, vec2(.265, .842), .0104, .64, gold);
    light += lamp(uv, vec2(.310, .924), .0096, .54, honey);
    light += lamp(uv, vec2(.067, .548), .0171, .38, gold);
    light += lamp(uv, vec2(.187, .462), .0100, .42, honey);
    light += lamp(uv, vec2(.221, .236), .0094, .28, gold);
    light += lamp(uv, vec2(.344, .381), .0068, .34, honey);
    light += lamp(uv, vec2(.377, .722), .0072, .43, gold);
    light += lamp(uv, vec2(.422, .460), .011, .72, honey);
    light += lamp(uv, vec2(.563, .333), .016, .64, gold);
    light += lamp(uv, vec2(.609, .573), .011, .67, gold);
    light += lamp(uv, vec2(.642, .894), .0063, .40, honey);
    light += lamp(uv, vec2(.756, .779), .0102, .71, gold);
    light += lamp(uv, vec2(.850, .849), .0160, .85, honey);
    light += lamp(uv, vec2(.931, .740), .0105, .67, gold);
    light += lamp(uv, vec2(.818, .594), .0180, .54, gold);
    light += lamp(uv, vec2(.698, .483), .0082, .36, honey);
    light += lamp(uv, vec2(.918, .349), .0214, .42, gold);
    light += lamp(uv, vec2(.771, .271), .0112, .35, honey);
    light += lamp(uv, vec2(.660, .349), .0083, .26, gold);
    gl_FragColor = vec4(light, 1.0);
  }
`

const backdropFragment = /* glsl */ `
  uniform sampler2D velvet;
  uniform sampler2D garland;
  uniform float hasPhoto;
  uniform vec2 crop;
  uniform float bulbs;
  varying vec2 area;
  void main() {
    vec2 uv = (area - .5) * crop + .5;
    vec2 mid = (uv - vec2(.48, .45)) * vec2(1.13, .83);
    vec3 forest = vec3(.009, .027, .020) * exp(-dot(mid, mid) * 3.0);
    vec3 colour = mix(forest, texture2D(velvet, uv).rgb, hasPhoto);
    colour += texture2D(garland, uv).rgb * bulbs;
    float vignette = 1.0 - smoothstep(.28, .79, length((area - .5) * vec2(1.05, .79))) * .46;
    gl_FragColor = vec4(colour * vignette, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export function makeBackdrop(renderer: THREE.WebGLRenderer, invalidate: () => void) {
  let alive = true
  let loaded = false
  const geometry = new THREE.PlaneGeometry(2, 2)
  // The bokeh pattern is static. The refraction pass can sample it without rerunning the lamp shader.
  const glow = new THREE.WebGLRenderTarget(768, 512, { type: THREE.HalfFloatType, depthBuffer: false })
  const garland = new THREE.ShaderMaterial({ vertexShader: screenVertex, fragmentShader: garlandFragment })
  const lampPlane = new THREE.Mesh(geometry, garland)
  lampPlane.frustumCulled = false
  renderer.setRenderTarget(glow)
  renderer.render(new THREE.Scene().add(lampPlane), new THREE.Camera())
  renderer.setRenderTarget(null)
  garland.dispose()
  const texture = new THREE.TextureLoader().load('/velvet-boughs.webp', () => {
    if (alive) {
      loaded = true
      material.uniforms.hasPhoto.value = 1
      invalidate()
    }
  }, undefined, () => {
    loaded = true
    invalidate()
  })
  texture.colorSpace = THREE.SRGBColorSpace
  const material = new THREE.ShaderMaterial({
    uniforms: {
      velvet: { value: texture }, garland: { value: glow.texture }, hasPhoto: { value: 0 },
      crop: { value: new THREE.Vector2(1, 1) }, bulbs: { value: 1 },
    },
    vertexShader: screenVertex,
    fragmentShader: backdropFragment,
    depthWrite: false,
  })
  const plane = new THREE.Mesh(geometry, material)
  plane.frustumCulled = false
  plane.renderOrder = -10

  return {
    plane,
    ready: () => loaded,
    size(aspect: number) {
      const photo = 1.5
      material.uniforms.crop.value.set(Math.min(1, aspect / photo), Math.min(1, photo / aspect))
    },
    light(visible: number) { material.uniforms.bulbs.value = visible },
    dispose() {
      alive = false
      glow.dispose()
      texture.dispose()
      geometry.dispose()
      material.dispose()
    },
  }
}

export function studioEnvironment(renderer: THREE.WebGLRenderer, lit: boolean) {
  const width = 384
  const height = 192
  const data = new Float32Array(width * height * 4)
  const lamps = [
    // Softbox panes, a warm strip, and the surrounding strings of bulbs.
    { u: .846, v: .660, sx: .012, sy: .105, p: 11.8, rgb: [1, .842, .642], power: 8 },
    { u: .874, v: .654, sx: .012, sy: .101, p: 10.4, rgb: [1, .875, .747], power: 8 },
    { u: .903, v: .645, sx: .012, sy: .093, p: 8.7, rgb: [1, .908, .826], power: 8 },
    { u: .641, v: .578, sx: .0085, sy: .132, p: 10.0, rgb: [.59, .87, 1], power: 5 },
    { u: .617, v: .644, sx: .028, sy: .175, p: 1.15, rgb: [.49, .64, .76], power: 2 },
    { u: .813, v: .500, sx: .043, sy: .32, p: .36, rgb: [1, .82, .68], power: 2 },
    { u: .290, v: .610, sx: .032, sy: .190, p: 4.4, rgb: [1, .54, .25], power: 5 },
    { u: .453, v: .328, sx: .061, sy: .063, p: 2.6, rgb: [.47, .767, .63], power: 2 },
  ]

  const string = lit ? [
    [.51, .48, .01, 8], [.585, .42, .012, 15], [.621, .32, .014, 9], [.682, .36, .015, 8],
    [.799, .35, .012, 10], [.918, .41, .016, 17], [.965, .48, .014, 8], [.998, .609, .013, 10],
    [.123, .538, .016, 13], [.164, .443, .012, 15], [.374, .410, .014, 9],
  ] : []
  for (const [u, v, size, p] of string) {
    lamps.push({ u, v, sx: size, sy: size * 1.8, p, rgb: [1, .66, .35], power: 2 })
  }

  for (let y = 0; y < height; y++) {
    const v = (y + .5) / height
    for (let x = 0; x < width; x++) {
      const u = (x + .5) / width
      const i = (y * width + x) * 4
      const ambient = .022 + .080 * Math.exp(-Math.pow((v - .54) * 4.7, 2))
      data[i] = ambient * .61
      data[i + 1] = ambient * .91
      data[i + 2] = ambient * .77
      for (const { u: cx, v: cy, sx, sy, p, rgb, power } of lamps) {
        const dx = Math.min(Math.abs(u - cx), 1 - Math.abs(u - cx)) / sx
        const dy = Math.abs(v - cy) / sy
        const glow = Math.exp(-(dx ** power + dy ** power)) * p
        data[i] += glow * rgb[0]
        data[i + 1] += glow * rgb[1]
        data[i + 2] += glow * rgb[2]
      }
      data[i + 3] = 1
    }
  }

  const texture = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, THREE.FloatType)
  texture.mapping = THREE.EquirectangularReflectionMapping
  texture.colorSpace = THREE.LinearSRGBColorSpace
  texture.magFilter = texture.minFilter = THREE.LinearFilter
  texture.needsUpdate = true
  const generator = new THREE.PMREMGenerator(renderer)
  const environment = generator.fromEquirectangular(texture)
  generator.dispose()
  texture.dispose()
  return environment
}
