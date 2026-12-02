import * as THREE from 'three'
import { engraving, type Ornament } from '../design/model'
import { glassOrnament, pivotHeight } from './glass'
import { makeBackdrop, studioEnvironment } from './backdrop'

const defaultYaw = -.10
const defaultPitch = .026

export function mountStage(canvas: HTMLCanvasElement, design: Ornament, ready: () => void) {
  const context = canvas.getContext('webgl2', {
    alpha: false, depth: true, antialias: true, powerPreference: 'low-power', preserveDrawingBuffer: true,
  })
  if (!context) return null
  const gl = context
  const renderer = new THREE.WebGLRenderer({ canvas, context })
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.02
  renderer.transmissionResolutionScale = .66
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(33, 1, .12, 30)
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  let disposed = false
  let visible = true
  let firstFrame = true
  let frame = 0
  let clock = 0
  let fence: WebGLSync | null = null
  let drawWidth = 0
  let drawHeight = 0
  let held: { id: number; x: number; y: number } | undefined
  let yaw = defaultYaw
  let pitch = defaultPitch
  let targetYaw = yaw
  let targetPitch = pitch
  let lights = Number(design.lights)
  let targetLights = lights

  const set = makeBackdrop(renderer, invalidate)
  const environments: Partial<Record<'lit' | 'unlit', THREE.WebGLRenderTarget>> = {}
  function lightRoom(on: boolean) {
    const name = on ? 'lit' : 'unlit'
    const current = environments[name] ??= studioEnvironment(renderer, on)
    scene.environment = current.texture
  }
  lightRoom(design.lights)
  const ornament = glassOrnament(invalidate)
  ornament.update(design, engraving(design))
  const key = new THREE.DirectionalLight('#fff4df', 1.78)
  key.position.set(-3.94, 4.1, 4)
  const fill = new THREE.DirectionalLight('#99dec9', 1.31)
  fill.position.set(4.25, -.18, -1.70)
  const hearth = new THREE.PointLight('#ffc189', 17, 8, 2)
  hearth.position.set(-2.23, -.89, 2.11)
  const glint = new THREE.PointLight('#ffe0a2', 14, 7, 2)
  glint.position.set(2.17, .98, -1.61)
  const room = new THREE.HemisphereLight('#d6e2cd', '#324953', .85)
  const hook = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, pivotHeight - .013, .014),
    new THREE.Vector3(0, pivotHeight + .10, .015),
    new THREE.Vector3(-.012, 2.9, .002),
    new THREE.Vector3(-.038, 5.7, -.009),
  ])
  const cordMaterial = new THREE.MeshStandardMaterial({ color: '#b69667', roughness: .46, metalness: .70 })
  const cord = new THREE.Mesh(new THREE.TubeGeometry(hook, 34, .0105, 7, false), cordMaterial)
  scene.add(set.plane, ornament.rotor, cord, key, fill, hearth, glint, room)

  function draw(now: number) {
    frame = 0
    if (fence) {
      if (gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED) {
        invalidate()
        return
      }
      gl.deleteSync(fence)
      fence = null
    }
    const delta = clock ? Math.min((now - clock) / 1000, .08) : 1 / 60
    clock = now
    const smooth = motion.matches ? 1 : 1 - Math.exp(-delta * 17)
    const step = (value: number, target: number) => Math.abs(value - target) < .002 ? target : THREE.MathUtils.lerp(value, target, smooth)
    yaw = step(yaw, targetYaw)
    pitch = step(pitch, targetPitch)
    const wasLit = lights >= .5
    lights = step(lights, targetLights)
    if (wasLit !== (lights >= .5)) lightRoom(lights >= .5)
    ornament.rotor.rotation.set(pitch, yaw, 0, 'YXZ')
    set.light(lights)
    scene.environmentIntensity = 1.01 + lights * .13
    hearth.intensity = 17 * lights
    glint.intensity = 14 * lights
    renderer.render(scene, camera)
    fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
    gl.flush()

    if (firstFrame && set.ready() && ornament.ready()) {
      firstFrame = false
      ready()
    }
    if (yaw !== targetYaw || pitch !== targetPitch || lights !== targetLights) invalidate()
    else clock = 0
  }

  function invalidate() {
    if (!frame && !disposed && visible && !document.hidden && drawWidth && drawHeight) {
      frame = requestAnimationFrame(draw)
    }
  }

  function resize() {
    const box = canvas.getBoundingClientRect()
    drawWidth = box.width
    drawHeight = box.height
    if (!drawWidth || !drawHeight) return
    const scale = Math.min(window.devicePixelRatio || 1, 1.55, Math.sqrt(1_275_000 / (drawWidth * drawHeight)))
    renderer.setPixelRatio(scale)
    renderer.setSize(drawWidth, drawHeight, false)
    camera.aspect = drawWidth / drawHeight
    const distance = 8.35
    const viewHeight = Math.max(4.70, 3.48 / camera.aspect)
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(viewHeight / (2 * distance)))
    camera.position.set(0, .33, distance)
    camera.lookAt(0, .135, 0)
    camera.updateProjectionMatrix()
    set.size(camera.aspect)
    invalidate()
  }

  function turn(dx: number, dy: number) {
    targetYaw += dx
    targetPitch = THREE.MathUtils.clamp(targetPitch + dy, -.43, .45)
    invalidate()
  }

  function grab(event: PointerEvent) {
    if (held || event.button !== 0) return
    held = { id: event.pointerId, x: event.clientX, y: event.clientY }
    canvas.setPointerCapture(event.pointerId)
  }

  function move(event: PointerEvent) {
    if (held?.id !== event.pointerId) return
    turn((event.clientX - held.x) * .0106, (event.clientY - held.y) * .0064)
    held.x = event.clientX
    held.y = event.clientY
  }

  function release(event: PointerEvent) {
    if (held?.id === event.pointerId) held = undefined
  }

  function keydown(event: KeyboardEvent) {
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [.20, 0],
      ArrowRight: [-.20, 0],
      ArrowUp: [0, -.096],
      ArrowDown: [0, .096],
    }
    const move = moves[event.key]
    if (!move) return
    event.preventDefault()
    turn(...move)
  }

  function visibility() {
    cancelAnimationFrame(frame)
    frame = 0
    clock = 0
    invalidate()
  }

  const sizes = new ResizeObserver(resize)
  sizes.observe(canvas)
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    visibility()
  })
  intersection.observe(canvas)
  canvas.addEventListener('pointerdown', grab)
  canvas.addEventListener('pointermove', move)
  canvas.addEventListener('pointerup', release)
  canvas.addEventListener('pointercancel', release)
  canvas.addEventListener('lostpointercapture', release)
  canvas.addEventListener('keydown', keydown)
  document.addEventListener('visibilitychange', visibility)
  motion.addEventListener('change', visibility)
  resize()

  return {
    update(next: Ornament) {
      ornament.update(next, engraving(next))
      targetLights = Number(next.lights)
      invalidate()
    },
    reset() {
      targetYaw = defaultYaw
      targetPitch = defaultPitch
      invalidate()
    },
    dispose() {
      disposed = true
      cancelAnimationFrame(frame)
      if (fence) gl.deleteSync(fence)
      sizes.disconnect()
      intersection.disconnect()
      canvas.removeEventListener('pointerdown', grab)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerup', release)
      canvas.removeEventListener('pointercancel', release)
      canvas.removeEventListener('lostpointercapture', release)
      canvas.removeEventListener('keydown', keydown)
      document.removeEventListener('visibilitychange', visibility)
      motion.removeEventListener('change', visibility)
      set.dispose()
      ornament.dispose()
      for (const environment of Object.values(environments)) environment.dispose()
      cord.geometry.dispose()
      cordMaterial.dispose()
      renderer.dispose()
    },
  }
}
