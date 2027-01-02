import * as T from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { createCar } from './three/car.js'
import { createHuman } from './three/human.js'
import { buildGarage } from './three/garage.js'
import { buildInterior } from './three/interiors.js'
import { contact, polishedFloor, texture } from './three/surfaces.js'

import { lampBank } from './light-hold'
import { createFinish } from './three/finish.js'

const clamp = T.MathUtils.clamp

// Six separate luminaires, four metres apart. Grouping changes their controls, not their geometry.
function luminaires(scene, space) {
  const garage = space === 'parking'
  const warm = space === 'apartment'
  const color = warm ? 0xffdeb0 : garage ? 0xd8e7ff : 0xfff7e8
  const shell = new T.MeshStandardMaterial({ color: 0x99a0a8, metalness: 0.42, roughness: 0.37 })
  const halo = texture(128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, 'white')
    g.addColorStop(0.24, 'rgba(255,255,255,.38)')
    g.addColorStop(1, 'transparent')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 128, 128)
  })
  const cube = new T.BoxGeometry()
  function part(mat, x, y, z, w, h, d) {
    const obj = new T.Mesh(cube, mat)
    obj.scale.set(w, h, d)
    obj.position.set(x, y, z)
    scene.add(obj)
  }
  return Array.from({ length: 6 }, (_, i) => {
    const z = -4 * i - 1.75,
      y = garage ? 2.93 : 3.202,
      width = garage ? 2.35 : 1.26,
      depth = garage ? 0.115 : 0.235
    const diffuser = new T.MeshBasicMaterial({ color, toneMapped: false })
    const glow = new T.SpriteMaterial({
      map: halo,
      color,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    })
    part(shell, 0, y + 0.042, z, width + 0.05, 0.07, depth + 0.036)
    part(diffuser, 0, y, z, width, 0.034, depth)
    if (garage) for (const s of [-1, 1]) part(shell, s * 0.39, 3.058, z, 0.026, 0.17, 0.034)
    const bloom = new T.Sprite(glow)
    bloom.position.set(0, y - 0.068, z)
    bloom.scale.set(width * 1.86, 0.84, 1)
    scene.add(bloom)
    // A broad downward cone limits the light spill above the fixture.
    const point = new T.SpotLight(color, 0, garage ? 8 : 7, 1.23, 0.49, 2)
    point.position.set(0, y - 0.1, z)
    point.target.position.set(0, 0, z)
    scene.add(point, point.target)
    point.shadow.mapSize.set(768, 768)
    point.shadow.bias = -0.00022
    point.shadow.normalBias = 0.016
    point.shadow.camera.near = 0.2
    point.shadow.radius = 3.6
    return {
      point,
      set(value) {
        const v = Math.pow(value, 1.65)
        point.intensity = v * (garage ? 53 : 29)
        diffuser.color.set(color).multiplyScalar(0.025 + 5.5 * v)
        glow.opacity = v * 0.29
      },
    }
  })
}

// Approximate diffuse light returned by the floor and nearby surfaces. A soft
// longitudinal response avoids six extra specular point highlights on the car.
function indirectLight(scene, space) {
  const powers = new Float32Array(6)
  const warm = space === 'apartment',
    garage = space === 'parking'
  const mats = new Set()
  scene.traverse((obj) => {
    if (obj.isMesh)
      for (const mat of [obj.material].flat()) {
        if (mat.isMeshStandardMaterial) mats.add(mat)
      }
  })
  for (const mat of mats) {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.flow = { value: powers }
      shader.fragmentShader =
        'uniform float flow[6];\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
          vec3 pos=(vec4(-vViewPosition,1.)*viewMatrix).xyz+cameraPosition;
          float delta=pos.z+1.75;
          float power=0.;
          for(int k=0;k<6;k++){
            float dz=delta+float(k)*4.;
            power+=flow[k]*exp(-.189*dz*dz);
          }
          float spread=exp(-pos.x*pos.x*${garage ? '.045' : '.12'});
          float height=smoothstep(1.4,3.6,pos.y);
          vec3 tint=${warm ? 'vec3(1.,.71,.45)' : garage ? 'vec3(.78,.89,1.)' : 'vec3(1.,.97,.93)'};
          outgoingLight+=diffuseColor.rgb*tint*spread*power*(.16+.26*height);
          #include <opaque_fragment>`,
        )
    }
    mat.customProgramCacheKey = () => 'indirect-' + space
  }
  return powers
}

// A punctual spot can create a subpixel hotspot hundreds of times brighter
// than a real diffuser. Roll off only those peaks before building the bloom mips.
function softenGlints(shader) {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <opaque_fragment>',
    `
    float peak=max(max(outgoingLight.r,outgoingLight.g),outgoingLight.b);
    outgoingLight/=1.+max(0.,peak-.36)/1.15;
    #include <opaque_fragment>`,
  )
}

function release(scene) {
  const resources = new Set()
  scene.traverse((obj) => {
    if (obj.isInstancedMesh || obj.isSkinnedMesh) resources.add(obj)
    if (obj.geometry) resources.add(obj.geometry)
    if (obj.skeleton) resources.add(obj.skeleton)
    if (obj.shadow) resources.add(obj.shadow)
    if (obj.material)
      for (const mat of [obj.material].flat()) {
        resources.add(mat)
        for (const value of Object.values(mat)) if (value?.isTexture) resources.add(value)
      }
  })
  for (const r of resources) r.dispose?.()
}

export function sceneRenderer(canvas, space, fail) {
  const garage = space === 'parking'
  const warm = space === 'apartment'
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(40, 2, 0.06, 100)
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: false,
    alpha: false,
    powerPreference: 'high-performance',
  })
  try {
    return setup(scene, camera, renderer, canvas, space, garage, warm, fail)
  } catch (error) {
    release(scene)
    renderer.dispose()
    renderer.forceContextLoss()
    throw error
  }
}

function setup(scene, camera, renderer, canvas, space, garage, warm, fail) {
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  scene.background = new T.Color(warm ? 0x292019 : 0x0c1524)
  scene.fog = new T.FogExp2(scene.background, garage ? 0.026 : 0.016)
  const sky = new T.HemisphereLight(warm ? 0xffe9d4 : 0xe0edff, 0x8f96a3, garage ? 0.205 : 0.25)
  scene.add(sky)
  const studio = new RoomEnvironment()
  const env = new T.PMREMGenerator(renderer)
  const reflections = env.fromScene(studio, 0.025)
  scene.environment = reflections.texture
  scene.environmentIntensity = garage ? 0.085 : 0.055
  studio.dispose()
  env.dispose()

  const finish = createFinish(renderer, camera)
  renderer.autoClear = false
  if (garage) buildGarage(scene)
  else buildInterior(scene, space)
  const power = indirectLight(scene, space)
  const floor = polishedFloor(scene, space, renderer)
  const actor = garage ? createCar() : createHuman(space)
  actor.root.traverse((obj) => {
    if (obj.isMesh) {
      if (obj.material.name === 'tailLED') obj.material.color.multiplyScalar(3.2)
      if (obj.material.name === 'headLED') obj.material.color.multiplyScalar(5)
      obj.castShadow = !obj.isSprite && !obj.material.transparent
      obj.receiveShadow = true
      // More studio reflections on painted surfaces than the surrounding architecture.
      if (obj.material.isMeshStandardMaterial && garage) {
        obj.material.envMapIntensity = 2.8
        obj.material.onBeforeCompile = softenGlints
      }
    }
  })
  scene.add(actor.root)
  contact(actor.root, 0, 0, garage ? 3.8 : 0.82, garage ? 6.3 : 1.05, garage ? 0.84 : 0.16)
  const feet = garage
    ? []
    : [actor.footL, actor.footR].map((foot) => ({
        foot,
        shade: contact(scene, 0, 0, 0.26, 0.45, 0.64),
      }))
  if (garage)
    for (const side of [-1, 1]) {
      for (const z of [-1.41, 1.41]) contact(actor.root, side * 0.8, z, 0.55, 0.8, 0.76)
      const tail = new T.PointLight(0xff1710, 0.06, 1.75)
      tail.position.set(side * 0.69, 0.91, 2.43)
      actor.root.add(tail)
      const head = new T.SpotLight(0xe5f0ff, 16, 7, 0.52, 0.82)
      head.position.set(side * 0.65, 0.75, -2.31)
      head.target.position.set(side * 0.87, 0, -5.2)
      actor.root.add(head, head.target)
    }
  const lamps = luminaires(scene, space)
  const indicators = canvas.closest('.dm-view').querySelectorAll('.dm-rail i')
  const target = new T.Vector3()
  const grouped = lampBank(lamps.length),
    individual = lampBank(lamps.length)
  const gl = renderer.getContext()
  let fence = null,
    firstFrame = false
  // Never block the UI on gl.finish(). The loading overlay stays visible until
  // the GPU has finished rendering both views of the first frame.
  function ready() {
    if (!firstFrame) return false
    if (!fence) return true
    const status = gl.clientWaitSync(fence, 0, 0)
    if (status === gl.TIMEOUT_EXPIRED) return false
    gl.deleteSync(fence)
    fence = null
    if (status === gl.WAIT_FAILED) throw new Error('WebGL frame synchronization failed')
    return true
  }
  let disposed = false,
    stacked = false,
    compare = false,
    width = 0,
    height = 0
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    compare = canvas.closest('#demo').dataset.compare === 'true'
    stacked = compare && matchMedia('(max-width:740px)').matches
    const ratio = Math.min(Math.max(devicePixelRatio, 1.45), w < 700 ? 2 : 1.5, 1700 / w)
    const columns = compare && !stacked ? 2 : 1,
      rows = stacked ? 2 : 1
    width = Math.round((w * ratio) / columns)
    height = Math.round((h * ratio) / rows)
    renderer.setSize(width * columns, height * rows, false)
    camera.aspect = width / height
    camera.fov = clamp((garage ? 53 : 58) / camera.aspect, garage ? 29 : 32, 49)
    camera.updateProjectionMatrix()
    floor.resize(width, height)
    finish.resize(width, height)
  }
  // Both views share geometry, animation, shadow casters and exposure. Only the lamp
  // outputs change. Re-render the mirrored scene to keep each view's reflections local.
  function view(levels, x, y) {
    lamps.forEach((lamp, i) => {
      lamp.set(levels[i])
      power[i] = levels[i] ** 1.6
    })
    renderer.shadowMap.needsUpdate = true
    floor.reflect(renderer, camera)
    finish.render(scene, x, y, width, height)
  }
  function draw(state, now, reduced, reset) {
    if (disposed || !width || !canvas.clientWidth) return false
    const phase = Math.PI * state.position
    const distance = 20 * (state.position - (garage ? 0.033 : 0.012) * Math.sin(phase * 2))
    actor.root.position.z = -distance
    actor.update(distance)
    if (garage) {
      actor.root.position.x = 0.19 * Math.sin(distance * 0.22)
      actor.root.rotation.y = -Math.atan(0.19 * 0.22 * Math.cos(distance * 0.22))
    } else {
      actor.root.updateMatrixWorld(true)
      for (const { foot, shade } of feet) {
        foot.getWorldPosition(shade.position)
        shade.material.opacity = 0.69 * clamp(1 - (shade.position.y - 0.08) * 6, 0, 1)
        shade.position.y = 0.009
        shade.position.z -= 0.055
      }
    }
    // Keep the shadow budget constant. Two adjacent fixed luminaires cast the
    // moving subject's shadows, rather than a spotlight travelling with the actor.
    const first = clamp(Math.floor((distance - 1.75) / 4), 0, 4)
    const zone = clamp(Math.floor((distance + (garage ? 2.8 : 1.65) + 0.25) / 4), 0, 5)
    const { bright, standby, group } = state
    const groupPending = grouped.sample(zone, group, bright, standby, now, reduced, reset)
    const singlePending = individual.sample(zone, 1, bright, standby, now, reduced, reset)
    const primary = group === 1 ? individual.levels : grouped.levels
    lamps.forEach((lamp, i) => {
      lamp.point.castShadow = i === first || i === first + 1
      if (indicators[i]) indicators[i].style.opacity = String(0.18 + primary[i] * 0.82)
    })
    // The apartment has planters on both sides. Keep the dolly inside the
    // clear path as it passes the foliage at the midpoint.
    const lateralLimit = garage ? 3.04 : warm ? 1.04 : 1.5
    const x = lateralLimit * Math.sin(0.73 + phase * 0.63)
    const y = garage ? 1.18 + 0.2 * Math.sin(phase + 0.12) : 1.26 + 0.09 * Math.cos(phase)
    camera.position.set(x, y, -distance + (garage ? 9.6 : 7.35))
    target.set(garage ? 0.14 : 0.015, garage ? 1.46 : 1.49, -distance - (garage ? 3.6 : 2.8))
    camera.lookAt(target)
    camera.updateMatrixWorld()
    view(primary, 0, stacked ? height : 0)
    if (compare) view(individual.levels, stacked ? 0 : width, 0)
    if (!firstFrame) {
      firstFrame = true
      fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
      gl.flush()
    }
    return groupPending || singlePending
  }
  function lost(event) {
    event.preventDefault()
    fail()
  }
  canvas.addEventListener('webglcontextlost', lost)
  return {
    resize,
    draw,
    ready,
    dispose() {
      if (fence) gl.deleteSync(fence)
      disposed = true
      canvas.removeEventListener('webglcontextlost', lost)
      finish.dispose()
      floor.dispose()
      reflections.dispose()
      release(scene)
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
