import * as T from 'three'
import { createCar } from './car.js'
import { randomSource, stone, texture } from './surfaces.js'

const surface = (color, opt) => new T.MeshStandardMaterial({ color, roughness: 0.68, ...opt })

// Bake only static occlusion into the finish. All six light levels remain dynamic.
function finishes() {
  const grain = stone().image,
    rand = randomSource(913)
  function shade(ctx, x, y, dx, dy, w, h, opacity) {
    const g = ctx.createLinearGradient(x, y, x + dx, y + dy)
    for (const [offset, level] of [
      [0, 1],
      [0.2, 0.55],
      [0.6, 0.13],
      [1, 0],
    ]) {
      g.addColorStop(offset, 'rgba(13,15,16,' + opacity * level + ')')
    }
    ctx.fillStyle = g
    ctx.fillRect(x, y, w, h)
  }
  function concrete(w, h, tile, paint) {
    const map = texture(w, h, (ctx) => {
      ctx.fillStyle = '#e0dfd8'
      ctx.fillRect(0, 0, w, h)
      paint(ctx, w, h)
      ctx.globalCompositeOperation = 'multiply'
      ctx.globalAlpha = 0.62
      for (let x = 0; x < w; x += tile)
        for (let y = 0; y < h; y += tile) ctx.drawImage(grain, x, y, tile, tile)
      ctx.globalAlpha = 1
      // Short runoff marks and scuffs concentrate at the base and construction joints.
      for (let i = 0; i < w * 0.75; i++) {
        ctx.fillStyle = 'rgba(65,59,50,' + rand() * 0.14 + ')'
        ctx.fillRect(rand() * w, rand() < 0.5 ? 0 : h, 1 + rand() * 4, (rand() - 0.5) * h * 0.34)
      }
    })
    return surface(0xffffff, { map, roughness: 0.87 })
  }
  const column = (index) =>
    concrete(256, 1280, 384, (ctx, w, h) => {
      ctx.fillStyle = '#325667'
      ctx.fillRect(0, 364, w, 620)
      ctx.fillStyle = '#62747a'
      ctx.fillRect(0, 984, w, 254)
      ctx.fillStyle = '#4a5356'
      ctx.fillRect(0, 1238, w, 42)
      ctx.fillStyle = '#f4f3e9'
      ctx.textAlign = 'center'
      ctx.font = '600 130px Helvetica, sans-serif'
      ctx.fillText('B1', 128, 619)
      ctx.fillRect(54, 654, 148, 3)
      ctx.font = '500 64px Helvetica, sans-serif'
      ctx.fillText('A0' + (index + 1), 128, 738)
      for (const x of [0, w]) {
        const dx = x === 0 ? 1 : -1
        shade(ctx, x, 0, 10 * dx, 0, 10 * dx, h, 0.27)
        ctx.fillStyle = 'rgba(244,242,231,.35)'
        ctx.fillRect(x + dx * 3, 0, dx * 2, h)
      }
      shade(ctx, 0, 145, 0, 135, w, 135, 0.54)
      shade(ctx, 0, h, 0, -224, w, -224, 0.83)
      for (let i = 0; i < 75; i++) {
        ctx.fillStyle = 'rgba(36,40,41,' + rand() * 0.36 + ')'
        ctx.fillRect(rand() * w, h - rand() * 300, rand() * 30, rand() * 4)
      }
    })
  const wall = concrete(1024, 488, 256, (ctx, w, h) => {
    ctx.fillStyle = '#476674'
    ctx.fillRect(0, 266, w, 109)
    ctx.fillStyle = '#787e7f'
    ctx.fillRect(0, 399, w, h - 399)
    for (let x = 0; x < w; x += 256) {
      ctx.fillStyle = 'rgba(42,43,41,.33)'
      ctx.fillRect(x, 0, 2, h)
      for (const a of [42, 214])
        for (const b of [95, 208, 344]) {
          ctx.beginPath()
          ctx.arc(x + a, b, 2, 0, Math.PI * 2)
          ctx.fill()
        }
    }
    shade(ctx, 0, 0, 0, 144, w, 144, 0.65)
    shade(ctx, 0, h, 0, -105, w, -105, 0.86)
  })
  const ceiling = concrete(2048, 448, 224, (ctx, w, h) => {
    for (let x = 0; x < w; x += 112) {
      ctx.fillStyle = 'rgba(30,32,32,.38)'
      ctx.fillRect(x, 0, 1, h)
    }
    for (const y of [0, h]) {
      const d = y === 0 ? 124 : -124
      shade(ctx, 0, y, 0, d, w, d, 0.92)
    }
    // Cable tray, sprinkler mains and longitudinal girders under the slab.
    for (const offset of [0, 210, -210, 430, -430, 760, -760]) {
      const x = w / 2 + offset
      const span = Math.abs(offset) === 430 ? 117 : 72
      for (const dx of [span, -span]) shade(ctx, x, 0, dx, 0, dx, h, 0.58)
    }
  })
  const beam = concrete(2048, 56, 224, (ctx, w, h) => {
    shade(ctx, 0, 0, 0, 44, w, 44, 0.58)
    ctx.fillStyle = 'rgba(255,255,255,.42)'
    ctx.fillRect(0, h - 2, w, 2)
  })
  for (const mat of [wall, ceiling, beam]) {
    mat.map.wrapS = mat.map.wrapT = T.RepeatWrapping
  }
  wall.map.repeat.x = 5.5
  ceiling.map.repeat.y = 11
  const end = wall.clone()
  end.map = wall.map.clone()
  end.map.repeat.x = 2.4
  return { column, wall, end, ceiling, beam }
}

function exitSign() {
  const map = texture(1024, 224, (ctx) => {
    ctx.fillStyle = '#19272c'
    ctx.fillRect(0, 0, 1024, 224)
    ctx.fillStyle = '#e8ece2'
    ctx.font = 'bold 105px sans-serif'
    ctx.fillText('나가는 곳', 236, 148)
    ctx.font = '600 76px sans-serif'
    ctx.fillText('EXIT', 748, 145)
    ctx.strokeStyle = '#f2c970'
    ctx.lineWidth = 21
    ctx.beginPath()
    ctx.moveTo(186, 112)
    ctx.lineTo(58, 112)
    ctx.moveTo(117, 49)
    ctx.lineTo(54, 112)
    ctx.lineTo(117, 175)
    ctx.stroke()
  })
  return surface(0xffffff, { map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0.26 })
}

// Repeated elements share geometry and finish. Instance batches stay small on mobile.
export function buildGarage(scene) {
  const groups = new Map()
  const box = new T.BoxGeometry()
  const rod = new T.CylinderGeometry(0.5, 0.5, 1, 12)
  const plane = new T.PlaneGeometry()
  const shape = new T.Object3D()
  const { column, wall, end, ceiling, beam } = finishes()
  const raw = surface(0x757978),
    white = surface(0xdeddd1),
    rubber = surface(0x242526)
  const red = surface(0x84372c),
    metal = surface(0xa09f9a, { metalness: 0.52, roughness: 0.43 })
  const yellow = surface(0xd69f3e),
    dark = surface(0x323734)
  const occlusion = new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    map: texture(96, 96, (ctx) => {
      const g = ctx.createRadialGradient(48, 48, 0, 48, 48, 48)
      for (const [r, a] of [
        [0, 0.96],
        [0.35, 0.74],
        [0.63, 0.24],
        [1, 0],
      ])
        g.addColorStop(r, 'rgba(0,0,0,' + a + ')')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, 96, 96)
    }),
  })
  function put(mat, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0, geom = box) {
    shape.position.set(x, y, z)
    shape.rotation.set(rx, ry, rz)
    shape.scale.set(w, h, d)
    shape.updateMatrix()
    if (!groups.has(geom)) groups.set(geom, new Map())
    const byMaterial = groups.get(geom)
    if (!byMaterial.has(mat)) byMaterial.set(mat, [])
    byMaterial.get(mat).push(shape.matrix.clone())
  }
  const contact = (x, z, w, d) => put(occlusion, x, 0.011, z, w, d, 1, -Math.PI / 2, 0, 0, plane)
  const columns = Array.from({ length: 6 }, (_, i) => column(i))
  put(ceiling, 0, 3.93, -10, 19, 0.22, 44)
  const rand = randomSource(369)
  for (const side of [-1, 1]) {
    put(wall, side * 9.35, 1.9, -10, 0.3, 3.8, 44)
    put(dark, side * 9.16, 0.079, -10, 0.09, 0.158, 44)
    put(raw, side * 3.85, 3.56, -10, 0.6, 0.5, 44)
    for (const offset of [1.9, 2.2, 4.85]) {
      const x = side * offset
      const d = offset === 1.9 ? 0.13 : 0.075
      put(offset === 1.9 ? red : metal, x, 3.09, -10, d, 44, d, Math.PI / 2, 0, 0, rod)
      for (let z = -30; z < 12; z += 3) {
        put(metal, x, 3.09, z, d + 0.03, 0.055, d + 0.03, Math.PI / 2, 0, 0, rod)
        put(metal, x, 3.44, z, 0.02, 0.68, 0.02)
      }
    }
    put(white, side * 3.12, 0.003, -10, 0.09, 0.005, 44)
    put(yellow, side * 3.27, 0.002, -10, 0.048, 0.004, 44)
    for (let i = 0; i < 6; i++) {
      const z = 10 - i * 8,
        x = side * 3.85
      put(columns[i], x, 1.9, z, 0.74, 3.8, 0.76)
      contact(x, z, 2.55, 2.6)
      // Narrow wraparound rubber guards protect exposed edges of the column.
      for (const sx of [-1, 1])
        for (const sz of [-1, 1]) {
          const u = x + sx * 0.339,
            v = z + sz * 0.35
          put(rubber, u, 0.49, v, 0.116, 0.91, 0.116)
          for (const y of [0.53, 0.73, 0.86]) put(yellow, u, y, v, 0.12, 0.058, 0.12)
          for (const y of [0.17, 0.39, 0.64])
            put(metal, u, 0.001 + y, v + sz * 0.059, 0.013, 0.013, 0.007)
        }
      // Recessed extract grilles break up the long rear wall.
      if ((i + (side === 1 ? 1 : 0)) % 2 === 0) {
        put(dark, side * 9.168, 2.5, z - 2, 0.066, 0.7, 2.22)
        for (let j = 0; j < 9; j++)
          put(raw, side * 9.112, 2.21 + j * 0.073, z - 2, 0.066, 0.018, 2.15, 0, 0, side * 0.32)
      } else {
        put(raw, side * 9.104, 1.02, z - 1, 0.19, 1.24, 0.7)
        put(red, side * 8.996, 1.02, z - 1, 0.042, 1.18, 0.64)
        put(metal, side * 8.965, 1.07, z - 0.8, 0.034, 0.15, 0.033)
      }
      for (let b = 0; b < 3; b++) {
        const slot = z - ((b + 0.5) * 8) / 3
        if (slot < -32) continue
        put(white, side * 6.2, 0.003, slot + 4 / 3, 5.35, 0.004, 0.09)
        for (const a of [-0.67, 0.67]) {
          const sx = side * (7.96 + rand() * 0.036)
          put(rubber, sx, 0.066, slot + a, 0.18, 0.133, 0.62)
          put(yellow, sx, 0.109, slot + a, 0.19, 0.06, 0.31)
          contact(sx, slot + a, 0.57, 1.17)
        }
        contact(side * 9.15, slot, 1.9, 5.8)
      }
    }
  }
  for (let z = 10; z > -32; z -= 4) put(beam, 0, 3.57, z, 18.5, 0.48, 0.48)
  for (const x of [-0.41, 0.41]) put(metal, x, 3.15, -10, 0.035, 0.076, 44)
  for (const x of [-0.23, -0.15, -0.08, 0.16])
    put(dark, x, 3.167, -10, 0.052, 44, 0.052, Math.PI / 2, 0, 0, rod)
  for (let z = -31; z < 12; z += 0.36) put(raw, 0, 3.132, z, 0.82, 0.035, 0.032)
  for (let z = -28; z < 12; z += 8) {
    put(white, 0, 0.004, z, 0.22, 0.005, 1.78)
    for (const s of [-1, 1]) put(white, s * 0.33, 0.004, z - 0.55, 0.205, 0.006, 1.09, 0, s * 0.78)
  }
  for (const z of [-32, 12]) put(end, 0, 1.9, z, 19, 3.8, 0.25)
  put(dark, 0, 2.34, -31.75, 3.92, 0.9, 0.18)
  put(exitSign(), 0, 2.34, -31.65, 3.82, 0.836, 0.015)

  // Set a single pose per bay, shared by the body, wheels and their contact shadows.
  const bays = [
    [1, 3.34, 1],
    [-1, 6, 3],
    [-1, -2, 0],
    [1, -4.65, 2],
    [-1, -7.33, 1],
    [1, -10, 3],
    [1, -12.66, 0],
    [-1, -15.34, 2],
    [-1, -20.65, 3],
    [1, -23.33, 1],
    [-1, -26, 0],
    [1, -28.65, 3],
  ]
  const colors = [0x39434d, 0xa5a39e, 0x232d34, 0xe2e1db]
  const poses = bays.map(([side, z, tint], i) => {
    const pose = new T.Object3D()
    const length = 0.94 + rand() * 0.066
    const x = side * (6.1 + (1 - length) * 1.41 + rand() * 0.08)
    z += (rand() - 0.5) * 0.19
    pose.position.set(x, 0, z)
    pose.rotation.y = (side * Math.PI) / 2 + (i % 3 === 1 ? Math.PI : 0) + (rand() - 0.5) * 0.036
    pose.scale.set(0.96 + 0.04 * rand(), 1 + (i % 3) * 0.042, length)
    pose.updateMatrix()
    contact(x, z, 7.25, 3.5)
    for (const axle of [-1, 1])
      for (const wheel of [-1, 1]) contact(x + axle * 1.41 * length, z + wheel * 0.79, 0.92, 0.52)
    return { matrix: pose.matrix, color: new T.Color(colors[tint]) }
  })
  // Reuse the car model. Batch the four copies of each wheel part with the parked fleet.
  const parked = createCar(0xffffff).root
  parked.updateMatrixWorld()
  const parts = new Map()
  parked.traverse((obj) => {
    if (!obj.isMesh) return
    if (!parts.has(obj.geometry)) parts.set(obj.geometry, [])
    parts.get(obj.geometry).push(obj)
  })
  const matrix = new T.Matrix4()
  for (const [geometry, objects] of parts) {
    const material = objects[0].material
    const paint = material.isMeshPhysicalMaterial
    const finish = material.isMeshBasicMaterial
      ? material.color.r > material.color.g * 1.5
        ? red
        : metal
      : material
    const mesh = new T.InstancedMesh(geometry, finish, poses.length * objects.length)
    let index = 0
    for (const obj of objects)
      for (const pose of poses) {
        mesh.setMatrixAt(index, matrix.multiplyMatrices(pose.matrix, obj.matrixWorld))
        if (paint) mesh.setColorAt(index, pose.color)
        index++
      }
    mesh.receiveShadow = true
    scene.add(mesh)
  }
  for (const [geom, materials] of groups)
    for (const [mat, matrices] of materials) {
      const instances = new T.InstancedMesh(geom, mat, matrices.length)
      matrices.forEach((matrix, i) => instances.setMatrixAt(i, matrix))
      instances.receiveShadow = true
      scene.add(instances)
    }
}
