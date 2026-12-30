import * as T from "three";

// One linear HDR scene, a reduced highlight buffer, and a single display
// transform. All kernels use the current frame so seeking never ghosts.
export function film(renderer: T.WebGLRenderer, camera: T.PerspectiveCamera) {
  const hdr = renderer.extensions.has("EXT_color_buffer_float");
  const depth = new T.DepthTexture(1, 1, T.UnsignedIntType);
  const world = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    depthTexture: depth,
  });
  const glow = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    depthBuffer: false,
  });
  const px = new T.Vector2(),
    scene = new T.Scene(),
    lens = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const shader = (code: string) =>
    new T.ShaderMaterial({
      uniforms: {
        frame: { value: world.texture },
        bloom: { value: glow.texture },
        zBuf: { value: depth },
        pixel: { value: px },
        near: { value: camera.near },
        far: { value: camera.far },
      },
      vertexShader:
        "varying vec2 st; void main(){st=uv; gl_Position=vec4(position.xy,0.,1.);}",
      depthTest: false,
      depthWrite: false,
      fragmentShader:
        `varying vec2 st;
 uniform sampler2D frame,bloom,zBuf;
 uniform vec2 pixel;
 uniform float near,far;
 ` + code,
    });
  const extract = shader(`
 void main(){
  vec3 sum=vec3(0.);
  for(int j=0;j<9;j++){
    vec2 p=vec2(j%3,j/3)-1.;
    vec3 c=texture2D(frame,st+p*pixel*1.6).rgb;
    sum+=min(vec3(9.),max(c-.87,vec3(0.)));
  }
  gl_FragColor=vec4(sum/9.,1.);
 }`);
  const finish = shader(`
 float distanceAt(vec2 p){return (near*far)/(far-texture2D(zBuf,p).r*(far-near));}
 vec3 sampleAt(vec2 p){return texture2D(frame,p).rgb;}
 float luma(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
 // Compare depth slopes on opposite sides so a flat tilted plane
 // doesn't darken itself, and reject unrelated foreground silhouettes.
 float horizon(vec2 offset,float d,float r){
  float h=d-distanceAt(st+offset);
  return h*inversesqrt(r*r+h*h)*(1.-smoothstep(.36,1.6,abs(h)));
 }
 void main(){
  vec3 c=sampleAt(st);
  vec2 dx=vec2(pixel.x,0.),dy=vec2(0.,pixel.y);
  vec3 a=sampleAt(st-dx),b=sampleAt(st+dx),e=sampleAt(st-dy),f=sampleAt(st+dy);
  float h=abs(luma(a-b)),v=abs(luma(e-f));
  if(max(h,v)>.037){
    vec2 along=normalize(vec2(luma(e-f),luma(b-a)))*pixel;
    c=mix(c,.5*(sampleAt(st+along*.84)+sampleAt(st-along*.84)),.66);
  }
  float d=distanceAt(st);
  if(d<85.){
   float ao=0.;
   vec2 spoke=vec2(.89,.46);
   for(int i=0;i<6;i++){
    float radius=(1.55+float(i*i)*.51)*min(1.,28./d);
    vec2 delta=spoke*pixel*radius;
    float scale=.728*radius*pixel.y*d;
    ao+=max(0.,horizon(delta,d,scale)+horizon(-delta,d,scale)-.065);
    spoke=mat2(-.737,.676,-.676,-.737)*spoke;
   }
   c*=max(.48,1.-ao*.113);
  }
  vec3 glow=vec3(0.);
  for(int i=0;i<12;i++){
   float theta=float(i)*2.4;
   vec2 tap=vec2(cos(theta),sin(theta))*(2.+float(i)*1.38)*pixel;
   glow+=texture2D(bloom,st+tap).rgb;
  }
  vec2 screen=st-.5;
  c=(c+glow*.019)*(1.075-.63*dot(screen,screen));
  c=mix(vec3(luma(c)),c,1.074);
  gl_FragColor=vec4(max(c,0.),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb=clamp((gl_FragColor.rgb-.43)*1.047+.43,0.,1.);
 }`);
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), finish);
  quad.frustumCulled = false;
  scene.add(quad);
  let ratio = 1,
    limit = 1,
    frames = 0,
    elapsed = 0;
  function resolution(scale: number) {
    ratio = scale;
    renderer.setPixelRatio(scale);
    renderer.setSize(innerWidth, innerHeight, false);
    renderer.getDrawingBufferSize(px);
    world.setSize(px.x, px.y);
    glow.setSize(Math.ceil(px.x / 4), Math.ceil(px.y / 4));
    px.set(1 / px.x, 1 / px.y);
  }
  return {
    resize() {
      limit = Math.min(
        devicePixelRatio,
        1.8,
        Math.sqrt(2820000 / (innerWidth * innerHeight)),
      );
      resolution(limit);
    },
    draw(s: T.Scene, dt: number) {
      if (dt > 0 && dt < 0.16) {
        frames++;
        elapsed += dt;
        if (elapsed > 2.4) {
          const fps = frames / elapsed;
          if (fps < 32 && ratio > limit * 0.74)
            resolution(Math.max(limit * 0.74, ratio * 0.86));
          else if (fps > 55 && ratio < limit)
            resolution(Math.min(limit, ratio * 1.09));
          frames = elapsed = 0;
        }
      }
      if (!hdr) {
        renderer.render(s, camera);
        return;
      }
      renderer.setRenderTarget(world);
      renderer.render(s, camera);
      renderer.setRenderTarget(glow);
      quad.material = extract;
      renderer.render(scene, lens);
      renderer.setRenderTarget(null);
      quad.material = finish;
      renderer.render(scene, lens);
    },
  };
}
