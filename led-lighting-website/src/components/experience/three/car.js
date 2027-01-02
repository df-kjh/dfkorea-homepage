import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const { abs, cos, sin, PI, sqrt } = Math
const smooth = T.MathUtils.smoothstep
const mix = (a, b, t) => a + (b - a) * t
const axle = 1.41,
  radius = 0.346
const metal = (color, roughness, metalness) =>
  new T.MeshStandardMaterial({ color, roughness, metalness, side: T.DoubleSide })
const lit = (color) => new T.MeshBasicMaterial({ color, side: T.DoubleSide, toneMapped: false })

// Build a curved panel from a grid. Double sided materials handle the mirrored side.
function grid(rows, cols, point) {
  const p = [],
    index = []
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j <= cols; j++) {
      p.push(...point(i / rows, j / cols))
      const a = i * (cols + 1) + j,
        b = a + cols + 1
      if (i < rows && j < cols) index.push(a, b, a + 1, a + 1, b, b + 1)
    }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

// Batch fixed panels per finish. The four wheels share one separate set of buffers.
function batch(parked) {
  const parts = new Map()
  function add(mat, g) {
    g.deleteAttribute('uv')
    if (!parts.has(mat)) parts.set(mat, [])
    parts.get(mat).push(g)
  }
  function tube(mat, r, points) {
    if (parked && r < 0.004) return
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
    add(
      mat,
      new T.TubeGeometry(
        path,
        Math.max(parked ? Math.ceil(points.length / 2) : points.length, 3),
        r,
        parked ? 3 : 5,
      ),
    )
  }
  function box(mat, x, y, z, w, h, d, angle = 0) {
    add(mat, new T.BoxGeometry(w, h, d).rotateX(angle).translate(x, y, z))
  }
  function finish() {
    const group = new T.Group()
    for (const [mat, pieces] of parts) {
      const mesh = new T.Mesh(mergeGeometries(pieces), mat)
      mesh.castShadow = mesh.receiveShadow = mat.isMeshStandardMaterial
      group.add(mesh)
    }
    return group
  }
  return { add, tube, box, finish }
}
function wheel(rubber, trim, alloy, parked) {
  const segments = parked ? 18 : 32
  const { add, box, finish } = batch(parked)
  function disk(mat, r, width, x) {
    add(mat, new T.CylinderGeometry(r, r, width, segments).rotateZ(PI / 2).translate(x, 0, 0))
  }
  function ring(mat, r, t, x) {
    add(mat, new T.TorusGeometry(r, t, parked ? 4 : 6, segments).rotateY(PI / 2).translate(x, 0, 0))
  }
  if (parked) {
    disk(rubber, radius, 0.198, 0)
    disk(trim, 0.236, 0.01, 0.101)
    ring(alloy, 0.23, 0.009, 0.108)
    for (let i = 0; i < 5; i++) box(alloy, 0.111, 0, 0, 0.01, 0.452, 0.024, (i * PI) / 5)
    return finish()
  }
  disk(rubber, 0.34, 0.182, 0)
  // Rounded tread shoulders keep the tyre in contact with the floor when viewed obliquely.
  for (const x of [-0.068, -0.023, 0.023, 0.068]) ring(rubber, 0.321, 0.025, x)
  ring(rubber, 0.278, 0.002, 0.119)
  ring(rubber, 0.293, 0.053, 0.066)
  ring(rubber, 0.258, 0.005, 0.11)
  disk(trim, 0.247, 0.205, 0)
  ring(alloy, 0.237, 0.009, 0.106)
  disk(metal(0x52565a, 0.48, 0.6), 0.182, 0.007, 0.103)
  for (let i = 0; i < 10; i++) {
    const a = (i * PI) / 5
    box(trim, 0.109, 0.139 * cos(a), 0.139 * sin(a), 0.01, 0.19, 0.05, a)
    box(alloy, 0.116, 0.139 * cos(a), 0.139 * sin(a), 0.008, 0.197, 0.021, a + 0.19)
  }
  disk(alloy, 0.062, 0.02, 0.114)
  disk(trim, 0.046, 0.009, 0.127)
  for (let i = 0; i < 5; i++) {
    const a = (i * 2 * PI) / 5
    box(alloy, 0.132, 0.032 * cos(a), 0.032 * sin(a), 0.01, 0.01, 0.01, a)
  }
  return finish()
}

// Cross sections run from the nose (-Z) to the rear (+Z).
// Columns describe half-width, shoulder height and roof height in metres.
const sections = [
  [-2.29, 0.837, 0.777, 0.818],
  [-2.06, 0.882, 0.821, 0.865],
  [-1.56, 0.925, 0.901, 0.933],
  [-1.16, 0.911, 0.923, 0.978],
  [-0.87, 0.903, 0.932, 1.164],
  [-0.46, 0.896, 0.954, 1.386],
  [-0.16, 0.898, 0.966, 1.454],
  [0.35, 0.905, 0.984, 1.466],
  [0.68, 0.914, 0.996, 1.426],
  [1.12, 0.922, 1.014, 1.3],
  [1.56, 0.93, 1.029, 1.142],
  [1.84, 0.916, 1.041, 1.085],
  [2.09, 0.89, 1.048, 1.083],
  [2.28, 0.844, 1.037, 1.067],
]
function profile(z) {
  let i = 1
  while (i < sections.length - 1 && z > sections[i][0]) i++
  const a = sections[i - 1],
    b = sections[i],
    p = sections[i - 2] || a,
    q = sections[i + 1] || b
  const d = b[0] - a[0],
    t = (z - a[0]) / d
  return [1, 2, 3].map((k) => {
    const slopeA = (b[k] - p[k]) / (b[0] - p[0]),
      slopeB = (q[k] - a[k]) / (q[0] - a[0])
    return mix(a[k], b[k], t * t * (3 - 2 * t)) + d * t * (1 - t) * mix(slopeA, -slopeB, t)
  })
}

const samples = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n))
const arch = (z) => {
  const offset = abs(abs(z) - axle)
  return offset > 0.395 ? 0.17 : 0.335 + sqrt(0.395 ** 2 - offset ** 2)
}
// The corner sweep is shared by the fascia, deck, hood and quarter panels.
const sweep = (x, z) =>
  z - 0.25 * (z > 0 ? 1 : -1) * Math.max(0, (abs(z) - 1.89) / 0.4) ** 2 * x ** 6
function flank(s, z, y, out = 0) {
  const [w, b] = profile(z)
  const turn = Math.max(0, 1 - (b - y) / 0.145)
  const character = 0.009 * Math.exp(-(((b - y - 0.096) / 0.034) ** 2))
  const hip =
    character +
    0.021 * cos(7 * (b - y)) -
    0.074 * turn ** 2 -
    0.048 * Math.max(0, 1 - (y - 0.17) / 0.18)
  return [s * (w + hip + out), y, sweep(1, z)]
}
function roof(x, z, out = 0) {
  const [w, b, h] = profile(z)
  const edge = w - 0.053 - 0.125 * (h - b) - 0.079 * Math.min(1, (h - b) * 4)
  return [edge * x, h - (0.024 + 0.085 * (h - b)) * x * x + out, sweep(x, z)]
}
function glassSide(s, z, v, out = 0) {
  const [, b] = profile(z)
  const base = flank(s, z, b),
    top = roof(s, z)
  return [mix(base[0], top[0], v) + s * (out + 0.013 * sin(v * PI)), mix(b, top[1], v), base[2]]
}
function plateMaterial() {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 108
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#e7eaed'
  ctx.fillRect(0, 0, 512, 108)
  ctx.font = 'bold 86px Arial, sans-serif'
  ctx.fillStyle = '#151a20'
  ctx.textAlign = 'center'
  ctx.fillText('128 가 3746', 256, 85, 455)
  for (const x of [13, 499]) {
    ctx.fillStyle = '#69727e'
    ctx.beginPath()
    ctx.arc(x, 54, 5, 0, PI * 2)
    ctx.fill()
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return new T.MeshStandardMaterial({
    map,
    color: 0xf4f6fa,
    emissiveMap: map,
    emissive: 0x888e96,
    roughness: 0.38,
  })
}
function haloMaterial() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const ctx = canvas.getContext('2d')
  const glow = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  glow.addColorStop(0, 'rgba(255,32,12,.72)')
  glow.addColorStop(0.32, 'rgba(255,8,2,.24)')
  glow.addColorStop(1, 'rgba(255,0,0,0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, 64, 64)
  return new T.SpriteMaterial({
    map: new T.CanvasTexture(canvas),
    blending: T.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  })
}

export function createCar(color = 0xaebdca) {
  // Garage instances use white paint for per-instance tinting. Keep their silhouettes
  // while spending fewer triangles on details too small to resolve across the aisle.
  const parked = color === 0xffffff
  const subdivisions = (n) => (parked && n > 3 ? Math.ceil(n / 2) : n)
  const panel = (rows, cols, point) => grid(subdivisions(rows), subdivisions(cols), point)
  // The smooth outer lacquer reflects ceiling strips independently of the satin base coat.
  const body = parked
    ? metal(color, 0.31, 0.49)
    : new T.MeshPhysicalMaterial({
        color,
        roughness: 0.32,
        metalness: 0.54,
        clearcoat: 0.94,
        clearcoatRoughness: 0.212,
        side: T.DoubleSide,
      })
  const trim = metal(0x171b20, 0.3, 0.4),
    rubber = metal(0x17181a, 0.81, 0.02)
  const window = metal(0x132029, 0.218, 0.25),
    alloy = metal(0xc1c8cf, 0.24, 0.7)
  const plateBand = metal(0x245592, 0.4, 0.08)
  const red = lit(0xff1d14),
    white = lit(0xf6fdff),
    diffuser = lit(0xa40512)
  red.name = 'tailLED'
  white.name = 'headLED'
  const lens = metal(0x560818, 0.14, 0.29)
  const { add, tube, box, finish } = batch(parked)
  const rear = 2.28,
    front = -2.29
  box(rubber, 0, 0.224, 0, 1.41, 0.117, 3.99)
  add(
    body,
    panel(72, 32, (u, v) => roof(2 * v - 1, mix(front, rear, u))),
  )
  // Preserve a painted roof and C-pillars around the inset glass.
  for (const [a, b, bow] of [
    [-1.13, -0.375, 0.093],
    [0.77, 1.635, 0.129],
  ]) {
    const windscreen = (u, v) => {
      const x = 2 * v - 1
      return roof(
        x * (0.925 - 0.029 * sin(PI * u)),
        mix(a + bow * x * x, b - bow * x * x, u),
        0.004,
      )
    }
    add(window, panel(25, 34, windscreen))
    for (const t of [0, 1]) {
      tube(
        trim,
        0.006,
        samples(32, (v) => windscreen(t, v)),
      )
      tube(
        trim,
        0.006,
        samples(16, (u) => windscreen(u, t)),
      )
    }
    if (a > 0 && !parked) {
      for (let i = 1; i <= 9; i++) {
        tube(
          trim,
          0.0012,
          samples(18, (v) => windscreen(i / 10, 0.03 + 0.94 * v)),
        )
      }
    }
  }
  // Shark-fin antenna tapers upwards and towards the trailing edge of the roof.
  add(
    body,
    panel(12, 16, (u, v) => {
      const t = 1 - u
      return [
        0.032 * t * sin(2 * PI * v),
        1.425 + u * 0.075,
        0.585 + 0.063 * u + 0.099 * t * cos(2 * PI * v),
      ]
    }),
  )
  for (const s of [-1, 1]) {
    tube(
      trim,
      0.0035,
      samples(26, (t) => roof(s * 0.951, mix(-0.35, 0.758, t), 0.001)),
    )
  }

  for (const s of [-1, 1]) {
    add(
      body,
      panel(74, 5, (u, v) => glassSide(s, mix(front, rear, u), v)),
    )
    for (const [a, b] of [
      [front, -axle - 0.395],
      [-axle - 0.395, -axle + 0.395],
      [-axle + 0.395, axle - 0.395],
      [axle - 0.395, axle + 0.395],
      [axle + 0.395, rear],
    ]) {
      const curved = b - a < 0.8 && a > front && b < rear
      add(
        body,
        panel(curved ? 32 : 18, 18, (u, v) => {
          const z = mix(a, b, curved ? (1 - cos(PI * u)) / 2 : u)
          const y = curved ? 0.335 + 0.395 * sin(PI * u) : 0.17
          return flank(s, z, mix(y, profile(z)[1], v))
        }),
      )
    }
    for (const center of [-axle, axle]) {
      const edge = [
        flank(s, center - 0.395, 0.17),
        ...samples(subdivisions(32), (t) =>
          flank(s, center - 0.395 * cos(t * PI), 0.335 + 0.395 * sin(t * PI)),
        ),
        flank(s, center + 0.395, 0.17),
      ]
      tube(trim, 0.015, edge)
      add(
        rubber,
        grid(edge.length - 1, 1, (u, v) => {
          const [x, y, z] = edge[Math.round(u * (edge.length - 1))]
          return [x - s * 0.23 * v, y, z]
        }),
      )
    }
    tube(
      trim,
      0.024,
      samples(12, (t) => flank(s, mix(-1, 1, t), 0.198, 0.022)),
    )
    tube(
      alloy,
      0.007,
      samples(12, (t) => flank(s, mix(-1, 1, t), 0.232, 0.014)),
    )

    const sidePane = (u, v) => {
      const z = mix(-1.055 + 0.117 * v, 1.505 - 0.29 * v, u)
      return glassSide(s, z, mix(0.04, 0.935, v), 0.005)
    }
    add(window, panel(48, 5, sidePane))
    for (const end of [0, 1]) {
      tube(
        alloy,
        0.008,
        samples(36, (t) => sidePane(t, end)),
      )
      tube(
        trim,
        0.009,
        samples(6, (t) => sidePane(end, t)),
      )
    }
    for (const z of [0.066, 1.054]) {
      add(
        trim,
        panel(1, 6, (u, v) =>
          glassSide(s, z + 0.084 * u + (z > 1 ? -0.23 : 0.026) * v, 0.04 + 0.895 * v, 0.009),
        ),
      )
    }
    for (const [z, end] of [
      [-1.025, -0.973],
      [0.114, 0.102],
      [1.15, 0.94],
    ]) {
      tube(
        trim,
        0.0039,
        samples(20, (t) => {
          const pos = mix(z, end, t)
          return flank(s, pos, mix(profile(z)[1], Math.max(0.228, arch(pos)), t), 0.002)
        }),
      )
    }
    for (const z of [-0.082, 0.931]) {
      const y = profile(z)[1] - 0.093
      tube(
        trim,
        0.015,
        samples(6, (t) => flank(s, z - 0.15 * t, y, 0.004)),
      )
      tube(
        alloy,
        0.009,
        samples(6, (t) => flank(s, z - 0.147 * t, y + 0.004, 0.015)),
      )
    }
    tube(trim, 0.024, [
      [0.852 * s, 0.937, -0.832],
      [0.943 * s, 0.984, -0.792],
      [0.99 * s, 1, -0.761],
    ])
    for (const [mat, y, h] of [
      [trim, 1, 0.054],
      [body, 1.02, 0.05],
    ]) {
      add(
        mat,
        new T.SphereGeometry(1, subdivisions(18), subdivisions(10))
          .scale(0.128, h, 0.074)
          .translate(0.989 * s, y, -0.768),
      )
    }
  }

  for (const z of [front, rear]) {
    const [, b] = profile(z)
    const sign = Math.sign(z)
    // Shift raised trim outward around the corner so the light strip meets the side lens.
    const end = (x, y, out = 0) => {
      const corner = x ** 12
      const recess = 0.065 * Math.max(0, 1 - (y - 0.17) / 0.22) ** 2
      // Blend the bumper crown, plate well and boot crease back to zero at the quarter panel.
      const bumper = 0.066 * smooth(y, 0.24, 0.468) * (1 - smooth(y, 0.505, 0.62))
      const well =
        0.045 *
        (1 - smooth(abs(x), 0.32, 0.61)) *
        smooth(y, 0.58, 0.655) *
        (1 - smooth(y, 0.778, 0.841))
      const crease = 0.021 * smooth(y, 0.79, 0.863) * (1 - smooth(y, 0.98, b))
      const crown = (1 - x * x) * 0.031 * smooth(y, 0.27, 0.5) * (1 - smooth(y, 0.964, b))
      const depth = out - recess + crown + (z > 0 ? bumper - well + crease : 0)
      return [
        x * (flank(1, z, y)[0] + corner * out * 0.42),
        y,
        sweep(x, z) + sign * depth * (1 - corner),
      ]
    }
    add(
      body,
      panel(48, z > 0 ? 52 : 22, (u, v) => end(2 * u - 1, mix(0.17, b, v))),
    )
    add(
      body,
      panel(36, 2, (u, v) => {
        const x = 2 * u - 1,
          top = roof(x, z),
          edge = end(x, b)
        return top.map((value, k) => mix(edge[k], value, v))
      }),
    )
    const band = (mat, w, y, h, lift = 0, out = 0.009) =>
      add(
        mat,
        panel(44, 4, (u, v) => {
          const x = 2 * u - 1
          return end(x * w, y + h * v + lift * x ** 4, out)
        }),
      )
    add(
      trim,
      panel(44, 10, (u, v) => end(2 * u - 1, 0.17 + (0.16 + 0.054 * (2 * u - 1) ** 4) * v, 0.012)),
    )
    for (const s of [-1, 1]) {
      add(
        trim,
        panel(12, 4, (u, v) =>
          flank(s, mix(z, sign * 1.831, u), 0.17 + (0.214 - 0.135 * u) * v, 0.003),
        ),
      )
    }
    band(alloy, 0.92, 0.228, 0.012, 0.053, 0.017)
    if (z === front) {
      // The parked cars share this front fascia, with the LED finish swapped for dark metal.
      const grille = (u, v) => end((2 * u - 1) * (0.61 - 0.135 * v), 0.322 + 0.292 * v, 0.01)
      add(trim, panel(32, 12, grille))
      for (const v of [0, 1])
        tube(
          alloy,
          0.006,
          samples(26, (t) => grille(t, v)),
        )
      for (let i = 0; i < 7; i++) {
        const v = 0.07 + 0.137 * i
        tube(
          rubber,
          0.008,
          samples(18, (t) => grille(t, v)),
        )
      }
      box(trim, 0, 0.491, -2.341, 0.541, 0.13, 0.032)
      box(plateBand, 0.24, 0.491, -2.358, 0.031, 0.105, 0.003)
      for (const s of [-1, 1]) {
        add(
          trim,
          panel(18, 5, (u, v) =>
            end(s * (0.47 + 0.53 * u), 0.603 + 0.08 * u + (0.114 - 0.05 * u) * v, 0.013),
          ),
        )
        tube(
          white,
          0.009,
          samples(18, (t) => end(s * (0.47 + 0.52 * t), 0.703 + 0.03 * t, 0.027)),
        )
        tube(
          white,
          0.015,
          samples(16, (t) => end(s * (0.564 + 0.283 * t), 0.649 + 0.04 * t, 0.026)),
        )
        add(
          trim,
          panel(10, 6, (u, v) =>
            end(s * (0.669 + 0.212 * u + 0.05 * v), 0.344 + (0.118 + 0.059 * u) * v, 0.011),
          ),
        )
        tube(
          alloy,
          0.005,
          samples(12, (t) => end(s * (0.67 + 0.21 * t), 0.351, 0.024)),
        )
      }
      continue
    }
    // Smoked tail panel with a thin continuous guide and individually recessed outer elements.
    band(trim, 1, 0.857, 0.125, 0.012, 0.012)
    band(lens, 1, 0.869, 0.093, 0.016, 0.019)
    band(diffuser, 1, 0.926, 0.018, 0.02, 0.024)
    band(red, 1, 0.933, 0.008, 0.02, 0.028)
    tube(
      trim,
      0.004,
      samples(42, (t) => end(1.92 * t - 0.96, 1.023, 0.005)),
    )
    for (const s of [-1, 1]) {
      tube(
        trim,
        0.004,
        samples(26, (t) =>
          end(s * (0.71 - 0.076 * t ** 4), 0.858 - 0.273 * (1 - (1 - t) ** 2), 0.008),
        ),
      )
      add(
        lens,
        panel(18, 6, (u, v) =>
          flank(s, mix(rear, 1.826, u), mix(0.869 + 0.092 * u, 0.996 - 0.024 * u, v), 0.007),
        ),
      )
      tube(
        red,
        0.006,
        samples(18, (t) => flank(s, mix(rear, 1.838, t), 0.957 + 0.009 * t, 0.014)),
      )
      for (let i = 0; i < 14; i++) {
        const x = 0.55 + i * 0.027
        const y = 0.91 - 0.026 * sin((PI * i) / 14)
        add(
          red,
          panel(2, 2, (u, v) =>
            end(s * (x + 0.018 * u + 0.018 * v), mix(y, 0.923 + 0.015 * x ** 4, v), 0.027),
          ),
        )
      }
      tube(
        lens,
        0.013,
        samples(14, (t) => end(s * (0.69 + 0.221 * t), 0.392 + 0.029 * t, 0.014)),
      )
      tube(
        diffuser,
        0.005,
        samples(14, (t) => end(s * (0.69 + 0.22 * t), 0.395 + 0.029 * t, 0.027)),
      )
      // Flush ultrasonic sensors on the convex face of the bumper.
      for (const x of [0.38, 0.85]) {
        tube(
          trim,
          0.0018,
          samples(12, (t) =>
            end(s * (x + 0.014 * cos(t * 2 * PI)), 0.493 + 0.012 * sin(t * 2 * PI), 0.002),
          ),
        )
      }
      box(white, s * 0.185, 0.789, 2.293, 0.049, 0.006, 0.015)
    }
    tube(
      trim,
      0.0035,
      samples(32, (t) => end(1.268 * t - 0.634, 0.586, 0.007)),
    )
    tube(
      alloy,
      0.004,
      samples(30, (t) => end(0.767 * t - 0.383, 0.804, 0.014)),
    )
    // A small enamel medallion sits on the black lens, clear of the registration recess.
    add(trim, new T.SphereGeometry(1, 24, 10).scale(0.051, 0.039, 0.012).translate(0, 0.91, 2.364))
    tube(
      alloy,
      0.004,
      samples(26, (t) => [0.043 * cos(2 * PI * t), 0.91 + 0.032 * sin(2 * PI * t), 2.373]),
    )
    tube(alloy, 0.004, [
      [-0.024, 0.9, 2.377],
      [0, 0.923, 2.377],
      [0.024, 0.9, 2.377],
    ])
    box(trim, 0, 0.715, 2.276, 0.544, 0.13, 0.026)
    box(plateBand, -0.24, 0.716, 2.291, 0.031, 0.105, 0.003)
    for (let i = -2; i <= 2; i++) box(trim, 0.102 * i, 0.227, 2.27, 0.014, 0.104, 0.084)
  }

  // Suspension moves the cabin alone. The wheel hubs stay a fixed radius above the road.
  const root = new T.Group(),
    cabin = finish()
  root.add(cabin)
  const plate = new T.Mesh(new T.PlaneGeometry(0.484, 0.105), plateMaterial())
  plate.position.set(0.017, 0.716, 2.292)
  const frontPlate = plate.clone()
  frontPlate.rotation.y = PI
  frontPlate.position.set(-0.017, 0.491, -2.36)
  cabin.add(plate, frontPlate)
  const halo = parked ? null : haloMaterial()
  if (halo)
    for (const x of [-0.68, -0.53, 0.53, 0.68]) {
      const light = new T.Sprite(halo)
      light.position.set(x, 0.927, sweep(x / 0.865, rear) + 0.084)
      light.scale.set(0.355, 0.124, 1)
      cabin.add(light)
    }
  const assembly = wheel(rubber, trim, alloy, parked),
    wheels = []
  for (const s of [-1, 1])
    for (const z of [-axle, axle]) {
      const rim = assembly.clone()
      rim.position.set(0.8 * s, radius, z)
      rim.scale.x = s
      wheels.push(rim)
      root.add(rim)
    }
  return {
    root,
    update(distance) {
      // Sample the same shallow undulations a wheelbase apart. Distance also works during scrubbing.
      const road = (z) => 0.005 * sin(1.52 * z) + 0.002 * sin(3.63 * z + 0.37)
      const nose = road(distance + axle),
        tail = road(distance - axle)
      cabin.position.y = (nose + tail) * 0.5
      cabin.rotation.x = (nose - tail) / (2 * axle)
      cabin.rotation.z = 0.0018 * sin(distance * 1.14)
      for (const rim of wheels) rim.rotation.x = -distance / radius
    },
  }
}
