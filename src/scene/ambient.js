import * as T from 'three'
export function interiorRender(renderer) {
  const buffer = new T.WebGLRenderTarget(1, 1, {
    depthTexture: new T.DepthTexture(1, 1),
    type: T.HalfFloatType,
    samples: 2,
  })
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const pass = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: {
        phase: { value: 0 },
        colorTex: { value: buffer.texture },
        depthTex: { value: buffer.depthTexture },
        inv: { value: new T.Matrix4() },
        res: { value: new T.Vector2() },
      },
      vertexShader:
        'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `
 uniform float phase;uniform sampler2D colorTex,depthTex;
 uniform mat4 inv;uniform vec2 res;varying vec2 v;
 vec3 pos(vec2 p){vec4 a=inv*vec4(p*2.-1.,texture2D(depthTex,p).r*2.-1.,1.);return a.xyz/a.w;}
 void main(){
 vec3 p=pos(v);vec3 n=normalize(cross(dFdx(p),dFdy(p)));
 float rot=phase;vec2 dir=vec2(cos(rot),sin(rot)); float ao=0.;
 for(int i=0;i<32;i++){
 float radius=.003+.24*pow(float(i)/32.,1.6);
 dir=mat2(-.737,.676,-.676,-.737)*dir;
 vec3 d=pos(v+dir*radius*vec2(res.y/res.x,1.)/max(.48,-p.z))-p;
 float l=length(d);
 ao+=max(0.,dot(n,d)/(l+.0001)-.07)*max(0.,1.-l*2.35);
 }
 vec3 rgb=texture2D(colorTex,v).rgb*max(.31,1.-ao*.093);
 rgb*=1.08-.42*dot(v-.5,v-.5);
 rgb=rgb*vec3(1.02,1.0,.965);rgb=rgb/(1.+.315*max(rgb-.59,vec3(0.)));
 gl_FragColor=vec4(rgb,1.);
 #include <colorspace_fragment>
 }`,
    }),
  )

  const acc = new T.WebGLRenderTarget(1, 1, {
    depthBuffer: false,
    type: T.HalfFloatType,
  })
  const display = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.MeshBasicMaterial({ map: acc.texture }),
  )
  const m = pass.material
  m.uniforms.weight = { value: 1 }
  m.fragmentShader =
    'uniform float weight;' +
    m.fragmentShader.replace('vec4(rgb,1.)', 'vec4(rgb,weight)')
  m.transparent = true
  m.depthTest = false
  m.depthWrite = false
  const render = (s, c, n = 0) => {
    const u = m.uniforms
    renderer.getDrawingBufferSize(u.res.value)
    const { x, y } = u.res.value
    buffer.setSize(x, y)
    acc.setSize(x, y)
    if (n)
      c.setViewOffset(
        x,
        y,
        ((n * 0.75487766) % 1) - 0.5,
        ((n * 0.5698403) % 1) - 0.5,
        x,
        y,
      )
    u.inv.value.copy(c.projectionMatrixInverse)
    u.weight.value = 1 / (n + 1)
    u.phase.value = n * 1.41
    renderer.setRenderTarget(buffer)
    renderer.render(s, c)
    renderer.setRenderTarget(acc)
    renderer.autoClear = !n
    renderer.render(pass, camera)
    renderer.autoClear = true
    renderer.setRenderTarget(null)
    renderer.render(display, camera)
    if (n) c.clearViewOffset()
  }
  return render
}
