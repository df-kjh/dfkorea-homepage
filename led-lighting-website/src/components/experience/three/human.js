import * as T from 'three'

const { PI, sin, cos, sqrt } = Math
const skin = 0xbb8365,
  hair = 0x211c19,
  leather = 0x342b27
const stride = 140

// Each moving part is a single indexed mesh. Build its contours in centimetres,
// bottom to top, with X forward and Z to the wearer's right.
function part(parent, material, build) {
  const vertices = [],
    triangles = [],
    colors = []
  const tint = new T.Color()
  function surface(color, rings, fold = 0, count = 24) {
    tint.setHex(color)
    for (const [i, [y, a, b, x = 0, z = 0, shade = 1]] of rings.entries()) {
      const base = vertices.length / 3
      for (let j = 0; j < count; j++) {
        const t = (2 * PI * j) / count
        const f =
          fold *
          (0.51 * sin(5 * t + y * 0.1) +
            0.23 * cos(8 * t + 0.14 * y) +
            0.38 * sin(0.9 * y + 2 * sin(t)))
        const value = shade * (1 + f * 0.18)
        vertices.push(
          x + (a + f) * cos(t),
          y + fold * sin(2 * t + y * 0.25) * 0.73,
          z + (b + f) * sin(t),
        )
        colors.push(tint.r * value, tint.g * value, tint.b * value)
        const k = base + j,
          l = base + ((j + 1) % count)
        if (i) triangles.push(k - count, k, l, l, l - count, k - count)
      }
    }
  }
  function oval(color, x, y, z, a, b, c, tilt = 0) {
    const rings = []
    for (let i = 0; i <= 8; i++) {
      const t = PI * (i / 8 - 0.5)
      rings.push([y + b * sin(t), a * cos(t), c * cos(t), x + tilt * sin(t), z])
    }
    surface(color, rings, 0, 14)
  }
  build(surface, oval)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setIndex(triangles)
  geometry.computeVertexNormals()
  const mesh = new T.Mesh(geometry, material)
  mesh.castShadow = mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}

function createHead(body, material) {
  const head = part(body, material, (surface, oval) => {
    surface(0xb87557, [
      [-9, 6, 6.5, -3],
      [-1, 5.6, 5.8, -2],
      [7, 6.4, 6.8, -1],
    ])
    surface(skin, [
      [0, 0.1, 1, 6],
      [1, 4, 4, 4],
      [3, 7.4, 5.7, 1.2],
      [7, 8.8, 7.6],
      [10, 9.4, 7.6, -0.6],
      [15, 9.6, 7.7, -0.5],
      [20, 6, 6, -1],
      [22, 0.1, 0.1, -2],
    ])
    surface(
      skin,
      [
        [6.5, 0.6, 1, 8],
        [7.5, 1.8, 1.65, 9],
        [11.7, 0.9, 1, 8.3],
      ],
      0,
      12,
    )
    oval(0x995845, 8.37, 4.9, 0, 0.52, 0.32, 2)
    for (const s of [-1, 1]) {
      oval(hair, 7.8, 11.6, 3.3 * s, 0.94, 0.43, 1.65)
      oval(0x47291d, 7.9, 10.6, 3.42 * s, 0.64, 0.34, 1.22)
      oval(skin, -0.82, 8.2, 7.62 * s, 1.5, 2.5, 1.1, 0.36)
      oval(0xb16c53, -0.76, 8.3, 8.54 * s, 0.78, 1.37, 0.28, 0.2)
      oval(hair, 1.35, 11.7, 7.15 * s, 1.06, 3.15, 0.77, 0.13)
    }
    // Taper the neckline and sweep the crown to one side.
    surface(
      hair,
      [
        [2.5, 0.5, 3, -7],
        [3, 1.8, 4.7, -6.8],
        [5, 3.1, 6.2, -6.5],
        [8, 4.3, 7.2, -6.2],
        [10.5, 6.3, 7.85, -4.85],
        [12, 8.5, 8.22, -2.7],
        [14, 10.35, 8.55, -0.6],
        [16.6, 10.15, 8.3, -0.25, -0.28],
        [19, 9.2, 7.66, -0.1, -0.56],
        [21.5, 6.7, 5.7, -0.3, -1],
        [22.8, 3.7, 3.3, -0.8, -1.2],
        [23.3, 0.2, 0.2, -1, -1.3],
      ],
      0.36,
      36,
    )
  })
  head.position.set(5.4, 67, 0)
  return head
}

function createArm(body, material, s, shirt, casual) {
  const upper = part(body, material, (surface) => {
    surface(
      shirt,
      [
        [-36, 0.5, 1],
        [-34, 5, 5],
        [-32, 6, 6],
        [-29, 6.68, 6.2],
        [-26, 6, 6],
        [-24, 6.6, 6.4],
        [-20, 6.23, 6.2],
        [-15, 6.8, 6.5],
        [-7, 7.1, 7],
        [-1, 7.6, 7.2],
        [2, 6.85, 6.53],
        [4.5, 4.8, 4],
        [5.8, 0.5, 0.5],
      ],
      0.48,
    )
  })
  const lower = part(upper, material, (surface, oval) => {
    surface(
      shirt,
      [
        [-25, 4, 4],
        [-22, 4.5, 4.2],
        [-21, 5, 4.9],
        [-19, 4.6, 4.6],
        [-17, 5.3, 5],
        [-12, 5.26, 5.2],
        [-8, 6, 5.5],
        [-5, 6.2, 5.8],
        [-3, 5.7, 5.5],
        [-2, 6.6, 6.4],
        [0, 6.2, 6.1],
        [3, 4, 4],
        [4, 0.5, 0.5],
      ],
      0.45,
    )
    surface(casual ? 0x807967 : 0xa6b5bd, [
      [-26, 3.6, 3.45],
      [-25.7, 4.32, 4],
      [-21.4, 4.66, 4.4],
      [-21, 4.05, 4],
    ])
    oval(skin, 0, -30, 0, 4.17, 6.3, 2.53, -0.32)
    for (let i = 0; i < 4; i++)
      oval(
        skin,
        -2.72 + i * 1.67,
        -35.65 - 0.8 * sin(i),
        -0.4 * s,
        1.13,
        3.53 + 0.7 * sin(i),
        1.54,
        -0.55,
      )
    oval(skin, 3.35, -31.8, -1.44 * s, 1.55, 3.97, 1.45, -0.5)
    if (s === -1) {
      surface(leather, [
        [-27.7, 3.88, 2.87],
        [-25.72, 3.88, 2.87],
      ])
      oval(0xb9b7b0, 0.15, -26.6, -3.1, 1.96, 1.96, 0.43)
      oval(0x252b37, 0.15, -26.6, -3.48, 1.65, 1.65, 0.22)
    }
  })
  upper.position.set(0, 56.7, 18.6 * s)
  upper.rotation.x = -0.113 * s
  lower.position.y = -32
  return (swing, lag) => {
    upper.rotation.z = -0.15 - 0.289 * swing
    upper.rotation.x = -s * (0.106 + 0.016 * lag)
    lower.rotation.z = 0.35 - 0.092 * lag
    lower.rotation.x = s * (0.066 - 0.042 * lag)
  }
}

// Bend a continuous trouser leg over the two bones. Sharing the knee rings
// lets the normals follow the cloth instead of shading two intersecting caps.
function trouserLeg(rig, cloth, pants) {
  const mesh = part(rig, cloth, (surface) => {
    surface(
      pants,
      [
        [-2, 5.9, 5.6, 0, 0, 0.55],
        [-1, 6.55, 6.2],
        [0.2, 6.57, 6.22],
        [1, 6.4, 6],
        [4, 6.7, 6.3, 0.45],
        [6, 6.2, 6],
        [9, 6.5, 6.15],
        [17, 6.75, 6.3, -0.3],
        [24, 7.55, 6.6, -0.95],
        [30, 7.6, 6.8, -0.85],
        [35, 7.15, 6.8, -0.38],
        [38, 7.4, 7.05, -0.2],
        [40, 7.05, 6.83],
        [41.5, 7.25, 7, 0.22],
        [44, 7.4, 7.2, 0.27],
        [48, 7.55, 7.4],
        [55, 8.9, 8],
        [64, 10, 8.6],
        [74, 11.2, 9.05],
        [79, 11.8, 9.1, -0.65],
        [84, 10.8, 8, -0.5],
        [89, 6, 6],
        [90, 0.1, 0.1],
      ],
      0.38,
      20,
    )
  })
  const geometry = mesh.geometry
  const position = geometry.attributes.position
  position.setUsage(T.DynamicDrawUsage)
  geometry.attributes.normal.setUsage(T.DynamicDrawUsage)
  const rest = position.array.slice()
  // The stationary bounds of the straight leg omit the toe-off pose.
  geometry.boundingSphere = new T.Sphere(new T.Vector3(0, 46, 0), 78)
  return (kneeX, kneeY, kneeZ, shin, thigh, length, lean) => {
    const lowerX = -sin(shin),
      lowerY = cos(shin)
    const upperX = -sin(thigh),
      upperY = cos(thigh)
    for (let i = 0; i < rest.length; i += 3) {
      const x = rest[i],
        y = rest[i + 1] - 41.5
      const blend = T.MathUtils.smoothstep(y, -11, 11)
      const axisX = lowerX + (upperX - lowerX) * blend
      const axisY = lowerY + (upperY - lowerY) * blend
      const along = (y * length) / 41.5
      position.array[i] = kneeX + axisX * along + axisY * x
      position.array[i + 1] = kneeY + axisY * along - axisX * x
      position.array[i + 2] = kneeZ + rest[i + 2] + lean * along
    }
    position.needsUpdate = true
    geometry.computeVertexNormals()
  }
}

function createLeg(rig, cloth, gloss, pants, s, casual) {
  const bendCloth = trouserLeg(rig, cloth, pants)
  const sole = casual ? 0x938977 : 0x19191b
  const shoe = part(rig, gloss, (surface, oval) => {
    surface(sole, [
      [-8, 0, 0, 5],
      [-8, 11.5, 4.25, 5],
      [-7.3, 13, 5.1, 5.8],
      [-5.7, 13.3, 5.2, 5.8],
      [-5.35, 12.9, 5, 5.8],
    ])
    surface(casual ? 0x59544e : leather, [
      [-5.8, 13, 5, 5.8],
      [-4.4, 12.55, 4.9, 5.8],
      [-3.5, 11.8, 4.8, 5.25],
      [-3, 9, 4.6, 2.4],
      [1, 6, 4.45, -0.2],
      [2, 5, 4.1, -0.23],
    ])
    oval(0x232225, 0, 0, 0, 4.8, 7.6, 4.1)
  })
  // The lowest vertex moves from the heel to the beveled toe. Compensate
  // for that pivot so the loaded sole stays planted as the root travels.
  const bevel = Math.atan2(0.7, 2.3)
  const toeOffset = 2.3 * (1 - cos(bevel)) - 0.7 * sin(bevel)
  function roll(a) {
    if (a > 0) return 6.5 * (cos(a) - 1) - 8 * sin(a)
    if (a >= -bevel) return 16.5 * (1 - cos(a)) - 8 * sin(a)
    return 18.8 * (1 - cos(a)) - 7.3 * sin(a) - toeOffset
  }
  function pose(t, height, sway) {
    let x = 34 - stride * t,
      angle = 0,
      clearance = 0,
      drift = 0
    if (t < 0.08) angle = 0.22 * (1 - t / 0.08) ** 2
    else if (t > 0.38 && t <= 0.61) angle = -0.84 * ((t - 0.38) / 0.23) ** 1.85
    if (t <= 0.61) x += roll(angle)
    else {
      const u = (t - 0.61) / 0.39
      // Ease out of toe-off, pass low under the body and reach ahead of
      // the hip just before heel strike. Reverse scrubbing uses the same path.
      const start = 34 - stride * 0.61 + roll(-0.84),
        end = 34 + roll(0.22)
      x = start + (end - start) * (1 - cos(PI * u)) * 0.5 + 54.6 * (1 - u) * u ** 5
      angle = -0.84 + (1.12 * (1 - cos(PI * Math.min(1, u * 1.1)))) / 2 - 0.06 * u ** 5
      clearance = 3.6 * sin(PI * u) ** 1.35
      drift = 1.24 * sin(PI * u) ** 2
    }
    const y =
      clearance +
      Math.max(
        8 * cos(angle) + 6.5 * sin(angle),
        8 * cos(angle) - 16.5 * sin(angle),
        7.3 * cos(angle) - 18.8 * sin(angle),
      )
    // Two equal leg segments. Ease the bend near full extension to avoid knee pops.
    const hipX = 3.6 * cos(2 * PI * t),
      dx = x - hipX,
      dy = height - y
    const distance = Math.hypot(dx, dy)
    const bend = sqrt(16 + 25 * Math.log1p(Math.exp((41.48 ** 2 - distance ** 2 / 4 - 16) / 25)))
    const kneeX = (hipX + x) / 2 + (bend * dy) / distance
    const kneeY = (height + y) / 2 + (bend * dx) / distance
    const ankleZ = (6.2 + drift) * s
    const kneeZ = (ankleZ + 8.25 * s + sway) * 0.5
    const length = Math.hypot(distance / 2, bend)
    bendCloth(
      kneeX,
      kneeY,
      kneeZ,
      Math.atan2(x - kneeX, kneeY - y),
      Math.atan2(kneeX - hipX, height - kneeY),
      length,
      (kneeZ - ankleZ) / length,
    )
    shoe.position.set(x, y, ankleZ)
    shoe.rotation.z = angle
  }
  return { pose, shoe }
}

function workBag(body, material) {
  // The back panel follows the torso. The hanging compartment has a little
  // independent inertia about the upper strap attachments.
  const canvas = 0x35383a,
    trim = 0x232527
  part(body, material, (surface) => {
    for (const s of [-1, 1]) {
      surface(trim, [
        [28, 1.1, 1.5, -6, s * 15],
        [37, 1.3, 2.2, 4, s * 17],
        [46, 1, 2.6, 8.9, s * 14.2],
        [53, 1, 2.65, 10, s * 12.8],
        [58, 1.35, 2.7, 9, s * 12.1],
        [60, 2, 2.7, 7.8, s * 11.8],
        [62, 4.1, 2.7, 5.4, s * 11.7],
        [63.5, 5.9, 2.7, 1, s * 11.6],
        [64.5, 3.8, 2.55, 1, s * 11.5],
        [64.85, 0.3, 0.5, 1, s * 11.5],
      ])
      surface(trim, [
        [46, 1, 2.4, -14, s * 10.5],
        [55, 1.15, 2.65, -11, s * 11],
        [60, 1.4, 2.7, -8, s * 11.4],
        [63, 2, 2.65, -5.3, s * 11.5],
        [64, 1.55, 2.5, -3, s * 11.5],
      ])
    }
  })
  const bag = part(body, material, (surface, oval) => {
    surface(
      canvas,
      [
        [-39, 0.5, 5],
        [-38, 5, 12],
        [-36, 6.5, 14.4],
        [-33, 6.9, 14.8],
        [-24, 6.8, 14.9],
        [-11, 6.6, 14.8],
        [-5, 6.3, 14.35, 0.35],
        [-2, 5.5, 13, 0.7],
        [0, 4.6, 11, 1.2],
        [1.7, 2.1, 7, 1.6],
        [2, 0.2, 4, 1.7],
      ],
      0.15,
      32,
    )
    surface(trim, [
      [-36, 1, 9, -4],
      [-34, 3.1, 12.2, -5.25],
      [-31, 3.6, 12.6, -5.6],
      [-20, 3.55, 12.15, -5.45],
      [-18, 3.45, 12, -5.36],
      [-17.7, 3.3, 11.9, -5.34, 0, 0.55],
      [-17, 3.25, 11.8, -5.2],
      [-16, 2.4, 10.6, -4.9],
      [-15.7, 0.2, 8, -4.8],
    ])
    oval(0x79624a, -8.08, -19, 7.4, 0.28, 1.9, 0.48, 0.3)
    oval(0x725640, -6.61, -9.3, 0, 0.29, 1.13, 2.42)
  })
  bag.position.set(-17.8, 55, 0)
  return bag
}

export function createHuman(space) {
  const root = new T.Group()
  const rig = new T.Group()
  rig.scale.setScalar(0.01)
  rig.rotation.y = PI / 2
  root.add(rig)
  const casual = space === 'apartment'
  const shirt = casual ? 0xa99a83 : 0xb4c2ca
  const pants = casual ? 0x364252 : 0x32363c
  const fabric = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.84 })
  const gloss = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.49 })
  const waist = part(rig, fabric, (surface) => {
    surface(pants, [
      [-10, 1, 4, -3],
      [-7, 9, 12, -3],
      [-4, 12, 14, -2],
      [1, 13.1, 16, -1],
      [7, 12.2, 16.4],
      [14, 11.5, 16.2],
      [15, 10, 15],
    ])
    if (!casual)
      surface(leather, [
        [10, 12.3, 16.7],
        [14, 12.35, 16.45],
      ])
  })
  const body = part(rig, fabric, (surface) => {
    const hem = casual
      ? [
          [6, 13.9, 18, -0.4],
          [6.5, 14.3, 18.3, -0.4],
          [10, 14.1, 18],
          [11, 14.3, 18.5],
        ]
      : [
          [13, 11.75, 16],
          [15, 12.85, 17],
          [16.5, 13.52, 17.5],
        ]
    surface(
      shirt,
      [
        ...hem,
        [18, 12.5, 17],
        [19.5, 13, 17.3],
        [21, 12.6, 17],
        [23, 12.9, 17.35],
        [26, 12.22, 17],
        [30, 12, 17],
        [35, 12.5, 17.5],
        [39, 12.9, 18.2],
        [46, 13.5, 19],
        [51, 13.25, 20],
        [52, 13, 20, 0, 0, 0.86],
        [52.4, 13.3, 20],
        [57, 11.8, 21],
        [60, 10.7, 18],
        [63, 9.33, 11, 1],
        [65, 6, 8, 2],
      ],
      0.72,
      36,
    )
    if (casual)
      surface(0x897b68, [
        [62, 8.8, 10, 2],
        [64, 8.1, 8.5, 2.6],
        [65, 6.5, 7, 3.3],
      ])
    else
      surface(0xbac5cb, [
        [61.5, 9.6, 10.5, 2],
        [62, 9.9, 10.7, 2],
        [67, 7.6, 7.5, 3],
        [67, 6.3, 6.3, 3],
      ])
  })
  const head = createHead(body, fabric)
  const bag = casual ? null : workBag(body, fabric)
  const limbs = [-1, 1].map((s) => ({
    s,
    arm: createArm(body, fabric, s, shirt, casual),
    leg: createLeg(rig, fabric, gloss, pants, s, casual),
  }))
  function update(distance) {
    const cycle = (distance * 100) / stride
    const t = cycle - Math.floor(cycle),
      angle = 2 * PI * t
    const height = 88.35 - 1.46 * cos(2 * angle - 0.68) - 0.14 * sin(angle)
    const sway = 1.94 * sin(angle - 0.24),
      swing = cos(angle - 0.24)
    waist.position.set(0, height, sway)
    waist.rotation.set(0.043 * sin(angle - 0.32), 0.158 * cos(angle), 0.013 * sin(2 * angle))
    body.position.copy(waist.position)
    body.rotation.set(
      0.012 * sin(angle - 0.51),
      -0.092 * swing,
      -0.049 + 0.011 * sin(2 * angle - 0.44),
    )
    if (bag)
      bag.rotation.set(
        -0.028 * sin(angle - 0.71),
        0.021 * cos(angle - 0.67),
        -0.026 + 0.012 * cos(2 * angle),
      )
    head.rotation.set(
      -0.015 * sin(angle - 0.64),
      0.077 * swing + 0.046 * sin(cycle * 1.77),
      0.022 + 0.015 * cos(2 * angle - 0.32),
    )
    for (const { s, arm, leg } of limbs) {
      arm(s * swing, s * cos(angle - 0.71))
      leg.pose(s === 1 ? t : (t + 0.5) % 1, height, sway)
    }
  }
  update(0)
  return { root, update, footL: limbs[0].leg.shoe, footR: limbs[1].leg.shoe }
}
