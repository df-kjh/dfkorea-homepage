import * as T from 'three'

export function randomSource(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

export function texture(width, height, paint) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  paint(canvas.getContext('2d'), width, height)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

// Layer coarse, cloudy concrete variation and fine pores into a seamless surface.
export function stone(floor = false, grout = false) {
  const rand = randomSource(675)
  const map = texture(512, 512, (ctx, w) => {
    ctx.fillStyle = floor ? '#dadbde' : '#c6c6c6'
    ctx.fillRect(0, 0, w, w)
    for (const scale of [8, 26, 100, 512]) {
      const grain = document.createElement('canvas')
      grain.width = grain.height = scale
      const layer = grain.getContext('2d')
      const px = layer.createImageData(scale, scale)
      for (let i = 0; i < px.data.length; i += 4) {
        px.data[i] = px.data[i + 1] = px.data[i + 2] = rand() * 255
        px.data[i + 3] = 255
      }
      layer.putImageData(px, 0, 0)
      ctx.globalAlpha = (floor ? 0.045 : 0.095) * (scale === 512 ? 1.6 : 1)
      ctx.drawImage(grain, 0, 0, w, w)
    }
    ctx.globalAlpha = 1
    if (grout) {
      ctx.fillStyle = '#84878d'
      ctx.fillRect(0, 0, 2, w)
      ctx.fillRect(0, 0, w, 2)
      ctx.fillStyle = '#f3f4f5'
      ctx.fillRect(2, 2, 1, w)
      ctx.fillRect(2, 2, w, 1)
    }
    if (!floor)
      for (let i = 0; i < 1400; i++) {
        ctx.fillStyle = 'rgba(12,16,19,' + rand() * 0.25 + ')'
        ctx.fillRect(rand() * w, rand() * w, rand() * 2.5, rand() * 3)
      }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return map
}

export function contact(parent, x, z, w, d, density = 0.8) {
  const map = texture(96, 96, (ctx) => {
    const g = ctx.createRadialGradient(48, 48, 0, 48, 48, 48)
    for (const [r, a] of [
      [0, 1],
      [0.45, 0.78],
      [0.75, 0.3],
      [1, 0],
    ])
      g.addColorStop(r, 'rgba(0,0,0,' + a + ')')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 96, 96)
  })
  const shade = new T.Mesh(
    new T.PlaneGeometry(w, d),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, opacity: density }),
  )
  shade.rotation.x = -Math.PI / 2
  shade.position.set(x, 0.012, z)
  parent.add(shade)
  return shade
}

// The virtual camera is reflected in the y=0 ground plane. Mip levels soften distant glossy reflections.
export function polishedFloor(scene, space, renderer) {
  const parking = space === 'parking'
  const w = parking ? 19 : 4.8
  const groundMap = stone(true, !parking)
  groundMap.repeat.set(w / (parking ? 3 : 1.15), 44 / (parking ? 3 : 1.15))
  const mirrorCam = new T.PerspectiveCamera()
  const vp = new T.Matrix4()
  const buffer = new T.WebGLRenderTarget(512, 256, {
    type: renderer.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  })
  const material = new T.MeshStandardMaterial({
    color: parking ? 0x53575a : space === 'apartment' ? 0xa69b87 : 0x777879,
    map: groundMap,
    bumpMap: groundMap,
    bumpScale: 0.003,
    roughness: parking ? 0.43 : 0.46,
    metalness: 0.065,
  })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.mirrorMatrix = { value: vp }
    shader.uniforms.mirrorTex = { value: buffer.texture }
    shader.vertexShader =
      'uniform mat4 mirrorMatrix; varying vec4 mirrorUV; varying vec3 worldFloor;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nworldFloor=(modelMatrix*vec4(transformed,1.)).xyz;mirrorUV=mirrorMatrix*vec4(worldFloor,1.);',
      )
    shader.fragmentShader =
      'uniform sampler2D mirrorTex; varying vec4 mirrorUV; varying vec3 worldFloor;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec2 reflectedUV = mirrorUV.xy/mirrorUV.w*.5+.5;
      float incidence=1.-max(0.,dot(normal,normalize(vViewPosition)));
      vec2 metres=worldFloor.xz;
      // Roughness is spatially varying. Industrial epoxy also shows the fine
      // longitudinal scuffs of vehicle tracks; the polished stone has no wheel marks.
      float tone=texture2D(map,metres*.09).r-.56;
      float scuffs=texture2D(map,metres*vec2(.77,.085)).r-.56;
      float tyre=1.-smoothstep(.045,.26,abs(abs(metres.x)-.82));
      float wear=${parking ? 'tyre*(.53+scuffs*2.4)' : '0.'};
      vec2 ripple=vec2(scuffs,tone)*vec2(.012,.045);
      vec2 coord=clamp(reflectedUV+ripple,vec2(.003),vec2(.997));
      float lod=clamp(.88+.89*incidence+2.*tone+wear,.8,3.2);
      vec3 reflected=textureLod(mirrorTex,coord,lod).rgb*.44;
      for(int j=1;j<=3;j++){
        vec2 tap=vec2(0.,float(j)*(.004+.003*wear));
        reflected+=.0933*(textureLod(mirrorTex,coord+tap,lod).rgb+textureLod(mirrorTex,coord-tap,lod).rgb);
      }
      float fresnel=.055+.42*pow(incidence,2.8);
      float edge=smoothstep(0.,.7,${parking ? '9.2' : '2.35'}-abs(metres.x));
      outgoingLight*=mix(.46,1.,edge)*(1.-.112*wear);
      outgoingLight+=reflected*fresnel*(1.-.29*wear)*(.93+.55*tone);
      #include <opaque_fragment>`,
      )
  }
  const surface = new T.Mesh(new T.PlaneGeometry(w, 44), material)
  surface.rotation.x = -Math.PI / 2
  surface.position.z = -10
  surface.receiveShadow = true
  scene.add(surface)
  const look = new T.Vector3()
  function reflect(renderer, cam) {
    mirrorCam.projectionMatrix.copy(cam.projectionMatrix)
    mirrorCam.position.copy(cam.position)
    mirrorCam.position.y *= -1
    cam.getWorldDirection(look)
    look.y *= -1
    mirrorCam.lookAt(look.add(mirrorCam.position))
    mirrorCam.updateMatrixWorld()
    vp.multiplyMatrices(mirrorCam.projectionMatrix, mirrorCam.matrixWorldInverse)
    surface.visible = false
    renderer.setRenderTarget(buffer)
    renderer.clear()
    renderer.render(scene, mirrorCam)
    renderer.setRenderTarget(null)
    surface.visible = true
  }
  return {
    reflect,
    dispose: () => buffer.dispose(),
    resize: (w, h) => buffer.setSize(Math.round(w * 0.57), Math.round(h * 0.57)),
  }
}
