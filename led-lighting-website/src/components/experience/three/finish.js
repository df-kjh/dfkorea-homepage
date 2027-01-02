import * as T from 'three'

// Render each view into the same linear-light framebuffer. Both halves share exposure,
// luminance response and camera parameters, so switching modes never changes metering.
export function createFinish(renderer, camera) {
  const hdr = renderer.extensions.has('EXT_color_buffer_float')
  const frame = new T.WebGLRenderTarget(2, 2, {
    type: hdr ? T.HalfFloatType : T.UnsignedByteType,
    depthTexture: new T.DepthTexture(2, 2),
    samples: 2,
    minFilter: T.LinearMipmapLinearFilter,
    generateMipmaps: true,
  })
  const ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const shader = new T.ShaderMaterial({
    uniforms: {
      frame: { value: frame.texture },
      depthTex: { value: frame.depthTexture },
      planes: { value: new T.Vector2(camera.near, camera.far) },
      screen: { value: new T.Vector2() },
      scale: { value: 1 },
    },
    vertexShader: `
      varying vec2 st;
      void main(){
        st=uv;
        gl_Position=vec4(position.xy,0.,1.);
      }`,
    fragmentShader: `
      varying vec2 st;
      uniform vec2 screen,planes;
      uniform sampler2D frame,depthTex;
      uniform float scale;
      float distanceAt(vec2 uv) {
        float z=texture2D(depthTex,uv).r;
        return planes.x*planes.y/(planes.y-z*(planes.y-planes.x));
      }
      // Paired depth taps reject continuous slopes (floor and walls), retaining creases
      // and contact shadows. The sampling radius remains fixed in world units.
      float contactShade(float d){
        float sum=0.;
        for(int i=0;i<6;i++){
          float a=float(i)*2.4;
          float radius=min(28.,scale*(.055+.059*float(i))/max(.5,d));
          vec2 stepUV=radius*vec2(cos(a),sin(a))/screen;
          float p=d-distanceAt(st+stepUV), q=d-distanceAt(st-stepUV);
          float threshold=.16+.025*float(i);
          float own=clamp((p+q)/threshold-.05,0.,1.);
          sum+=own*(1.-smoothstep(.26,.8,max(abs(p),abs(q))));
        }
        return 1.-.49*sum/6.;
      }
      vec3 spread(float level){
        vec3 blurred=textureLod(frame,st,level).rgb;
        return max(vec3(0.),min(blurred,vec3(5.))-vec3(.52));
      }
      void main(){
        vec3 base=textureLod(frame,st,0.).rgb;
        float distanceToCamera=distanceAt(st);
        base*=contactShade(distanceToCamera);
        float lod=max(0.,log2(screen.y/350.));
        vec3 bloom=.075*spread(2.+lod)+.115*spread(3.5+lod)+.14*spread(5.+lod);
        vec3 light=base+bloom;
        vec2 p=st-.5;
        light*=1.-.43*dot(p,p);
        light=mix(vec3(dot(light,vec3(.2126,.7152,.0722))),light,.89);
        gl_FragColor=vec4(light,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        gl_FragColor.rgb+=vec3((grain-.5)*.013);
      }`,
    depthTest: false,
    depthWrite: false,
  })
  const fullscreen = new T.Mesh(new T.PlaneGeometry(2, 2), shader)
  const stage = new T.Scene()
  stage.add(fullscreen)
  return {
    resize(w, h) {
      frame.setSize(w, h)
      shader.uniforms.screen.value.set(w, h)
      shader.uniforms.scale.value = h * 0.5 * camera.projectionMatrix.elements[5]
    },
    render(scene, x, y, w, h) {
      renderer.setRenderTarget(frame)
      renderer.clear()
      renderer.render(scene, camera)
      renderer.setRenderTarget(null)
      renderer.setViewport(x, y, w, h)
      renderer.render(stage, ortho)
    },
    dispose() {
      frame.dispose()
      shader.dispose()
      fullscreen.geometry.dispose()
    },
  }
}
