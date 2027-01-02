import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { randomSource, texture as surface } from './surfaces.js'

// Overlay progressively finer layers of elongated noise to give each cut of stone,
// brushed metal and grain of timber detail at both walking and viewing distance.
function finish(random, base, layers) {
  return surface(512, 512, (ctx, w, h) => {
    ctx.fillStyle = base
    ctx.fillRect(0, 0, w, h)
    const tile = document.createElement('canvas')
    for (const [cols, rows, strength] of layers) {
      tile.width = cols
      tile.height = rows
      const pixels = tile.getContext('2d')
      const data = pixels.createImageData(cols, rows)
      for (let i = 0; i < data.data.length; i += 4) {
        const v = random() * 255
        data.data[i] = data.data[i + 1] = data.data[i + 2] = v
        data.data[i + 3] = 255
      }
      pixels.putImageData(data, 0, 0)
      ctx.globalAlpha = strength
      ctx.globalCompositeOperation = 'overlay'
      ctx.drawImage(tile, 0, 0, w, h)
    }
  })
}

function architecture(scene, random, office) {
  const material = (color, roughness = 0.65, metalness = 0, map = null) =>
    new T.MeshStandardMaterial({ color, roughness, metalness, map })
  const stone = finish(random, '#d2c2ac', [
    [6, 24, 0.12],
    [8, 180, 0.11],
    [58, 350, 0.1],
    [512, 512, 0.15],
  ])
  const oak = finish(random, '#885b3e', [
    [24, 2, 0.21],
    [95, 6, 0.19],
    [320, 14, 0.25],
    [512, 512, 0.11],
  ])
  const alloy = office
    ? null
    : finish(random, '#dbb58f', [
        [7, 1, 0.14],
        [2, 16, 0.18],
        [512, 8, 0.12],
        [512, 512, 0.05],
      ])
  const plaster = finish(random, '#d4d2cd', [
    [32, 32, 0.04],
    [512, 512, 0.08],
  ])
  const m = {
    tile: material(0xffffff, 0.55, 0, stone),
    wood: material(0xffffff, 0.51, 0, oak),
    bronze: material(0xffffff, 0.34, 0.63, alloy),
    trim: material(0xb38c62, 0.28, 0.7),
    paint: material(office ? 0xaaaeb3 : 0xffffff, 0.91, 0, plaster),
    shadow: material(0x121418),
    joint: material(office ? 0x4c5257 : 0x776658),
    metal: material(0x32373b, 0.32, 0.48),
    chrome: material(0xa7a9a9, 0.26, 0.69),
    pot: material(office ? 0x53575b : 0x827667, 0.81, 0, stone),
    bark: material(0x533e2e),
    leaf: [0x56723b, 0x314928, 0x749151].map((c) => material(c, 0.58)),
  }
  const contact = surface(64, 64, (ctx) => {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, '#000')
    g.addColorStop(0.31, '#000b')
    g.addColorStop(0.57, '#0003')
    g.addColorStop(1, '#0000')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 64, 64)
  })
  m.contact = new T.MeshBasicMaterial({ map: contact, transparent: true, depthWrite: false })

  const batches = new Map()
  function add(mat, geo) {
    if (!batches.has(mat)) batches.set(mat, [])
    batches.get(mat).push(geo.index ? geo.toNonIndexed() : geo)
  }
  const cube = new T.BoxGeometry()
  function box(mat, x, y, z, w, h, d, angle = 0) {
    const g = cube.clone().scale(w, h, d)
    if (angle) g.rotateY(angle)
    add(mat, g.translate(x, y, z))
  }
  function rod(mat, from, to, base, top = base, n = 7) {
    const v = new T.Vector3().subVectors(to, from)
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v.clone().normalize())
    const center = from.clone().lerp(to, 0.5)
    add(
      mat,
      new T.CylinderGeometry(top, base, v.length(), n).applyQuaternion(q).translate(...center),
    )
  }
  function panel(mat, x, y, z, w, h, angle = 0) {
    add(mat, new T.PlaneGeometry(w, h).rotateY(angle).translate(x, y, z))
  }
  function commit() {
    for (const [mat, parts] of batches) {
      const geo = mergeGeometries(parts)
      geo.computeBoundingSphere()
      scene.add(new T.Mesh(geo, mat))
    }
  }
  return { material, m, add, box, rod, panel, commit, random }
}

function plant({ m, rod, add, random }, x, z, height) {
  add(m.contact, new T.PlaneGeometry(0.95, 1.06).rotateX(-Math.PI / 2).translate(x, 0.008, z))
  const vec = (...args) => new T.Vector3(...args)
  const base = vec(x, 0.035, z)
  const rim = vec(x, 0.56, z)
  rod(m.shadow, base, vec(x, 0.005, z), 0.16, 0.155, 24)
  rod(m.pot, base, rim, 0.177, 0.224, 32)
  rod(m.shadow, rim, vec(x, 0.565, z), 0.206, 0.206, 32)
  const crown = vec(x + 0.055, height * 0.75, z - 0.08)
  rod(m.bark, rim, crown, 0.036, 0.013)
  for (let i = 0; i < 17; i++) {
    const az = i * 2.4 + random() * 0.5
    const t = (i + 1) / 17
    const r = (0.21 + 0.27 * random()) * (1 - t * 0.65)
    const tip = vec(x + r * Math.cos(az), 0.91 + t * (height - 0.91), z + r * Math.sin(az) * 1.3)
    const fork = rim.clone().lerp(crown, t * 0.83)
    rod(m.bark, fork, tip, 0.012, 0.004, 5)
    for (let j = 0; j < 11; j++) {
      const p = tip.clone().lerp(fork, random() * 0.44)
      const a = az + j * 2.4
      const g = new T.SphereGeometry(0.11, 5, 3).scale(0.42, 0.113, 0.84 + random() * 0.5)
      g.rotateX(random() * 1.4 - 0.55).rotateY(a)
      add(m.leaf[j % 3], g.translate(p.x + Math.sin(a) * 0.066, p.y, p.z + Math.cos(a) * 0.066))
    }
  }
}

function ceiling({ box, m }, office) {
  box(m.joint, 0, 3.32, -10, 4.8, 0.1, 44)
  for (let z = -31; z <= 11; z += 2) {
    box(m.paint, 0, 3.265, z, 3.55, 0.03, 1.994)
    for (const s of [-1, 1]) {
      box(m.paint, s * 2.06, 3.202, z, 0.49, 0.14, 1.995)
      box(m.shadow, s * 1.79, 3.235, z, 0.06, 0.045, 2)
      if (office) {
        for (let i = 0; i < 4; i++)
          box(m.metal, s * (1.95 + 0.024 * i), 3.13, z, 0.012, 0.008, 1.86)
      }
    }
  }
}

function city({ box, panel, random }) {
  const distant = surface(2048, 512, (c, w, h) => {
    const gradient = c.createLinearGradient(0, 0, 0, h)
    gradient.addColorStop(0, '#0e1933')
    gradient.addColorStop(0.49, '#476283')
    gradient.addColorStop(0.68, '#846469')
    gradient.addColorStop(1, '#172535')
    c.fillStyle = gradient
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 105; i++) {
      const x = random() * w,
        y = 138 + random() * 154
      const width = 13 + random() * 48
      c.fillStyle = ['#182638', '#233548', '#10192c', '#1c2e44'][i % 4]
      c.fillRect(x, y, width, h - y)
      for (let k = x + 4; k < x + width - 2; k += 5) {
        for (let l = y + 4; l < h; l += 6) {
          if (random() < 0.72) continue
          c.fillStyle = ['#abbac2', '#d0ab80', '#63758a', '#839eb1'][Math.floor(random() * 4)]
          c.fillRect(k, l, 2, 1.5)
        }
      }
    }
  })
  const sky = new T.MeshBasicMaterial({ map: distant, fog: false })
  panel(sky, 0, 1, -45, 128, 32)
  for (const s of [-1, 1]) panel(sky, 29 * s, 1, -10, 104, 26, (-s * Math.PI) / 2)

  // Separate towers at different depths give the skyline real lateral parallax.
  const windows = surface(256, 512, (c, w, h) => {
    c.fillStyle = '#101a29'
    c.fillRect(0, 0, w, h)
    for (let y = 8; y < h; y += 16) {
      const empty = random() < 0.34
      const palette = random() < 0.65 ? ['#99bfde', '#526b8a'] : ['#f9d59f', '#967454']
      for (let x = 3; x < w; x += 10) {
        c.fillStyle = empty || random() < 0.64 ? '#1c2b40' : palette[Number(random() < 0.66)]
        c.fillRect(x, y, 7, 8)
      }
    }
  })
  const tower = new T.MeshBasicMaterial({ map: windows })
  const beacon = new T.MeshBasicMaterial({ color: 0xe84633 })
  box(tower, -3.6, -3.6, -39, 5.9, 20, 4)
  box(tower, 3.8, -5.8, -37, 4.5, 20, 4)
  for (let i = 0; i < 19; i++) {
    const x = (i % 2 === 0 ? -1 : 1) * (10 + random() * 12)
    const z = 9 - i * 2.9,
      top = -2 + random() * 11
    const w = 3 + random() * 4
    box(tower, x, top - 10, z, w, 20, w * 0.78)
    box(beacon, x, top + 0.05, z, 0.08, 0.12, 0.08)
  }
}

function officeRooms(parts) {
  const { m, material, box, panel, random } = parts
  city(parts)
  const glass = new T.MeshStandardMaterial({
    color: 0x80a1b6,
    metalness: 0.27,
    roughness: 0.13,
    transparent: true,
    opacity: 0.19,
    depthWrite: false,
  })
  const film = new T.MeshStandardMaterial({
    color: 0xc0d1db,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
  })
  const carpet = material(0x545960, 0.94)
  const leather = material(0x252a30, 0.52)
  box(carpet, 5.28, 0.001, -10, 5.84, 0.02, 44)
  box(m.paint, 5.25, 3.32, -10, 5.8, 0.2, 44)
  for (const s of [-1, 1]) {
    const x = 2.37 * s
    panel(glass, x, 1.6, -10, 44, 3.2, (-s * Math.PI) / 2)
    box(m.metal, x, 0.065, -10, 0.135, 0.13, 44)
    box(m.metal, x, 3.065, -10, 0.135, 0.155, 44)
    box(m.chrome, x - s * 0.068, 0.12, -10, 0.005, 0.008, 44)
    if (s > 0) {
      for (const [y, h] of [
        [1.05, 0.095],
        [1.125, 0.009],
      ]) {
        panel(film, x - 0.006, y, -10, 44, h, -Math.PI / 2)
      }
    }
    for (let z = -32; z <= 12; z += 1.375) {
      box(m.metal, x, 1.58, z, 0.12, 3.16, 0.052)
      box(m.joint, x - s * 0.061, 1.58, z, 0.006, 3.16, 0.01)
      if (s > 0) box(m.metal, 8.1, 1.58, z, 0.095, 3.16, 0.055)
    }
  }
  box(m.metal, -2.33, 0.24, -10, 0.25, 0.3, 44)
  box(m.joint, -2.33, 0.399, -10, 0.29, 0.025, 44)
  for (let z = -32; z <= 12; z += 5.5) {
    box(m.wood, 5.16, 1.59, z, 5.85, 3.18, 0.14)
    box(m.wood, 2.365, 1.59, z, 0.31, 3.18, 1.39)
    box(m.shadow, 2.205, 0.056, z, 0.016, 0.112, 1.39)
    for (let j = -4; j <= 4; j++) box(m.wood, 2.18, 1.62, z + j * 0.14, 0.07, 3, 0.079)
    box(m.metal, -2.34, 1.63, z, 0.34, 3.26, 0.39)
    if (z === 12) break
    box(m.chrome, 2.243, 1.12, z + 1.25, 0.038, 0.66, 0.04)
    for (const y of [0.83, 1.41]) box(m.chrome, 2.3, y, z + 1.25, 0.12, 0.034, 0.034)
    box(m.wood, 5.19, 0.769, z + 2.75, 3.61, 0.086, 1.19)
    for (const x of [3.8, 6.56]) box(m.metal, x, 0.38, z + 2.75, 0.09, 0.76, 0.81)
    for (const s of [-1, 1]) {
      for (const x of [4, 5.16, 6.32]) {
        const cz = z + 2.75 + s * (0.93 + random() * 0.1)
        box(leather, x, 0.48, cz, 0.52, 0.092, 0.47)
        box(leather, x, 0.75, cz + s * 0.205, 0.52, 0.59, 0.069)
        box(m.chrome, x, 0.26, cz, 0.057, 0.42, 0.057)
        for (const a of [-0.74, 0.74]) box(m.metal, x, 0.081, cz, 0.59, 0.048, 0.048, a)
      }
    }
  }
  for (let z = -30.5; z <= 12; z += 8.25) plant(parts, -1.978, z, 2.08 + random() * 0.23)
  for (let x = -2.34; x <= 2.4; x += 1.17) box(m.metal, x, 1.6, -31.96, 0.067, 3.2, 0.1)
  box(m.metal, 0, 0.19, -31.96, 4.75, 0.38, 0.16)
  panel(glass, 0, 1.6, -32, 4.7, 3.2)
}

function plaque(text, lit = false) {
  const map = surface(256, 96, (c, w, h) => {
    c.fillStyle = lit ? '#171612' : '#3c3029'
    c.fillRect(0, 0, w, h)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = lit ? '#ffe3b7' : '#dfc8a5'
    c.font = '500 64px sans-serif'
    c.fillText(text, w / 2, h / 2 + 3)
  })
  return lit ? new T.MeshBasicMaterial({ map }) : new T.MeshStandardMaterial({ map })
}

function elevator({ m, box, panel }, z, indicator) {
  box(m.shadow, -2.285, 1.194, z, 0.049, 2.388, 1.756)
  for (const s of [-1, 1]) {
    box(m.bronze, -2.244, 1.163, z + s * 0.356, 0.048, 2.307, 0.701)
    box(m.trim, -2.17, 1.193, z + s * 0.751, 0.185, 2.386, 0.083)
    box(m.bronze, -2.12, 1.214, z + s * 0.822, 0.096, 2.428, 0.084)
    box(m.shadow, -2.1, 1.214, z + s * 0.871, 0.026, 2.428, 0.012)
  }
  box(m.trim, -2.17, 2.35, z, 0.188, 0.077, 1.586)
  box(m.bronze, -2.12, 2.408, z, 0.096, 0.049, 1.728)
  box(m.chrome, -2.14, 0.012, z, 0.223, 0.024, 1.46)
  for (let i = 0; i < 3; i++) box(m.metal, -2.09 - i * 0.045, 0.025, z, 0.008, 0.003, 1.45)
  panel(indicator, -2.271, 2.599, z, 0.336, 0.126, Math.PI / 2)
}

function residence({ m, box, panel }, z, index, side) {
  box(m.wood, 2.265, 1.59, z, 0.127, 3.18, 1.826)
  box(m.shadow, 2.181, 1.168, z, 0.052, 2.336, 1.166)
  box(m.wood, 2.153, 1.13, z, 0.04, 2.232, 1.034)
  for (const s of [-1, 1]) {
    box(m.wood, 2.135, 1.16, z + s * 0.568, 0.115, 2.32, 0.08)
    box(m.trim, 2.197, 1.56, z + s * 0.879, 0.018, 3.12, 0.017)
  }
  box(m.wood, 2.135, 2.302, z, 0.115, 0.072, 1.209)
  box(m.metal, 2.116, 1.083, z + side * 0.4, 0.042, 0.307, 0.079)
  box(m.trim, 2.069, 1.053, z + side * 0.4, 0.067, 0.03, 0.027)
  box(m.trim, 2.035, 1.053, z + side * 0.318, 0.032, 0.035, 0.19)
  box(m.trim, 2.122, 1.541, z, 0.03, 0.027, 0.027)
  panel(plaque(String(1801 + index)), 2.187, 1.52, z + side * 0.737, 0.25, 0.094, -Math.PI / 2)
  box(m.metal, 2.176, 1.33, z + side * 0.737, 0.071, 0.184, 0.087)
}

function residences(parts) {
  const { m, box, random } = parts
  const indicator = plaque('▲ 18', true)
  const button = plaque('⌄', true)
  for (const s of [-1, 1]) {
    box(m.joint, s * 2.407, 1.63, -10, 0.12, 3.26, 44)
    box(m.joint, s * 2.307, 0.066, -10, 0.092, 0.132, 44)
    box(m.trim, s * 2.258, 0.127, -10, 0.012, 0.013, 44)
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 36; col++) {
        box(m.tile, s * 2.34, 0.44 + row * 0.62, 11.389 - col * 1.222, 0.097, 0.617, 1.218)
      }
    }
  }
  let index = 0
  for (let z = 7; z >= -28; z -= 8) {
    for (const s of [-1, 1]) {
      elevator(parts, z + s * 1.234, indicator)
      residence(parts, z + s * 1.42, index++, -s)
    }
    box(m.trim, -2.26, 1.173, z, 0.1, 0.481, 0.154)
    parts.panel(button, -2.207, 1.15, z, 0.082, 0.056, Math.PI / 2)
    for (const s of [-1, 1]) {
      const pillar = z - 4
      box(m.wood, s * 2.282, 1.61, pillar, 0.162, 3.22, 1.358)
      for (let j = -9; j <= 9; j++)
        box(m.wood, s * 2.178, 1.613, pillar + j * 0.069, 0.074, 3.043, 0.044)
      box(m.trim, s * 2.181, 0.089, pillar, 0.078, 0.178, 1.35)
    }
    plant(parts, index % 4 === 2 ? -1.912 : 1.912, z - 4, 1.95 + random() * 0.26)
  }
  box(m.tile, 0, 1.61, -32, 4.7, 3.22, 0.16)
  box(m.wood, 0, 1.601, -31.87, 2.904, 3.202, 0.112)
  box(m.trim, 0, 1.784, -31.79, 1.866, 1.227, 0.063)
  box(m.tile, 0, 1.784, -31.734, 1.806, 1.167, 0.059)
  for (let i = -10; i <= 10; i++) {
    const h = 0.314 + 0.57 * Math.abs(Math.sin(i * 0.26))
    box(m.bronze, 0.077 * i, 1.825 + 0.068 * Math.cos(i * 0.51), -31.685, 0.046, h, 0.046)
  }
  plant(parts, -1.78, -31.31, 2.204)
}

export function buildInterior(scene, space) {
  const office = space === 'building'
  const parts = architecture(scene, randomSource(office ? 602 : 1801), office)
  ceiling(parts, office)
  if (office) officeRooms(parts)
  else residences(parts)
  parts.commit()
}
