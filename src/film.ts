import { gpuProfiler } from "./profiler";
import { radiance } from "./radiance";
import { weatherGPU, volumeTexture, fallbackWeather } from "./weather";
import type { Replay } from "./battle";
import type { Strike } from "./motion";
import * as T from "three";

// One linear HDR scene, a reduced highlight buffer, and a single display
// transform. All kernels use the current frame so seeking never ghosts.
export function film(renderer: T.WebGLRenderer, camera: T.PerspectiveCamera) {
  const meter = gpuProfiler(
    renderer.getContext() as WebGL2RenderingContext,
    renderer.domElement,
  );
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
  const haze = glow.clone();
  const air = glow.clone();
  air.texture.minFilter = air.texture.magFilter = T.NearestFilter;
  const dusk = { value: 0 },
    solar = { value: new T.Vector3() },
    aperture = { value: 1 },
    stops = { value: 0 };
  const quality = { value: matchMedia("(max-width: 760px)").matches ? 1 : 2 };
  const seconds = { value: 0 },
    lowPixel = { value: new T.Vector2() },
    lensSize = { value: new T.Vector2() },
    toWorld = { value: new T.Matrix3() };
  const sunDepth = { value: null as T.Texture | null },
    lightSpace = { value: new T.Matrix4() };
  const clouds = { value: volumeTexture(fallbackWeather()) };
  const lights = { value: [new T.Vector4(), new T.Vector4()] },
    hues = { value: [new T.Color(), new T.Color()] };
  const plumes = { value: Array.from({ length: 3 }, () => new T.Vector4()) };
  const status = renderer.domElement.dataset;
  status.atmosphere = "WebGL";
  let warming = false;
  function warm() {
    if (
      !hdr ||
      warming ||
      quality.value === 0 ||
      !navigator.gpu ||
      new URLSearchParams(location.search).has("nogpu")
    )
      return;
    warming = true;
    weatherGPU()
      .then((data) => {
        clouds.value.dispose();
        clouds.value = volumeTexture(data);
        status.atmosphere = "WebGPU";
      })
      .catch(() => {
        status.atmosphere = "WebGL";
      });
  }
  const focus = { value: 18 },
    biome = { value: 0 },
    sunUV = { value: new T.Vector3() },
    axis = new T.Vector3();
  const px = new T.Vector2(),
    scene = new T.Scene(),
    lens = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const pulse = { value: new T.Vector4() },
    hit = new T.Vector3();
  const shader = (code: string) =>
    new T.ShaderMaterial({
      uniforms: {
        dusk,
        solar,
        aperture,
        stops,
        clouds,
        quality,
        seconds,
        lensSize,
        toWorld,
        lowPixel,
        lights,
        hues,
        plumes,
        sunDepth,
        lightSpace,
        origin: { value: camera.position },
        atmosphere: { value: air.texture },
        frame: { value: world.texture },
        bloom: { value: glow.texture },
        mist: { value: haze.texture },
        zBuf: { value: depth },
        pixel: { value: px },
        focus,
        biome,
        sunUV,
        pulse,
        near: { value: camera.near },
        far: { value: camera.far },
      },
      vertexShader:
        "varying vec2 st; void main(){st=uv; gl_Position=vec4(position.xy,0.,1.);}",
      depthTest: false,
      depthWrite: false,
      fragmentShader:
        `varying vec2 st;
 uniform sampler2D frame,bloom,zBuf,mist;
 uniform vec2 pixel;uniform float focus,biome;uniform vec3 sunUV;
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
  // Store the sun visibility mask alongside HDR highlights.
  float z=texture2D(zBuf,st).r;
  float d=(near*far)/(far-z*(far-near));
  gl_FragColor=vec4(sum/9.,smoothstep(34.,155.,d));
 }`);
  // Broad scattering and bloom change slowly across the image. Integrate
  // at quarter dimensions and upsample once, keeping edges at full size.
  const scatter = shader(`
 void main(){
  vec3 glow=vec3(0.);
  for(int i=0;i<12;i++){
   float theta=float(i)*2.4;
   vec2 tap=vec2(cos(theta),sin(theta))*(2.+float(i)*1.38)*pixel;
   glow+=texture2D(bloom,st+tap).rgb;
  }
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  vec2 path=sunUV.xy-st;
  float scatter=0.;
  if(sunUV.z>.001){
    for(int k=0;k<20;k++){
      vec2 tap=st+path*(float(k)+grain)*.041;
      float border=min(min(tap.x,tap.y),min(1.-tap.x,1.-tap.y));
      scatter+=texture2D(bloom,tap).a*smoothstep(.0,.069,border);
    }

  }
  gl_FragColor=vec4(glow,scatter);
 }`);
  const lighting = shader(radiance);
  const finish = shader(`
 uniform float quality,seconds,aperture,stops,dusk;
 uniform vec2 lowPixel;
 uniform sampler2D atmosphere;
 vec3 resolve(vec2 uv,float d){
   vec2 cell=uv/lowPixel-.5;
   vec2 center=floor(cell),f=fract(cell);
   vec3 sum=vec3(0.);float total=0.;
   for(int i=0;i<4;i++){
     vec2 off=vec2(i%2,i/2);
     vec4 tap=texture2D(atmosphere,(center+off+.5)*lowPixel);
     vec2 w=mix(1.-f,f,off);
     float z=abs(tap.w-d)/max(.075,d*.046);
     float weight=w.x*w.y/(1.+z*z);
     sum+=tap.rgb*weight;total+=weight;
   }
   return sum/max(total,.015);
 }

 uniform vec4 pulse;
 vec2 at;
 float distanceAt(vec2 p){return (near*far)/(far-texture2D(zBuf,p).r*(far-near));}
 vec3 sampleAt(vec2 p){return texture2D(frame,p).rgb;}
 // Golden-angle aperture. Discard samples in front of the focus plane
 // to keep silhouettes sharp when a cape crosses a distant highlight.
 vec3 lensBlur(vec3 c,float d){
   float coc=clamp((d-focus*1.24)/d,0.,1.)*min(1.,8./focus)*min(15.,.011/pixel.y)*aperture;
   if(coc<.6)return c;
   vec3 sum=c;
   float total=1.;
   vec2 v=vec2(.71,.704);
   for(int i=0;i<14;i++){
     vec2 uv=at+v*pixel*coc*sqrt((float(i)+.5)/14.);
     float z=distanceAt(uv);
     float w=smoothstep(focus*1.03,focus*1.56,z);
     sum+=sampleAt(uv)*w;total+=w;
     v=mat2(-.737,.676,-.676,-.737)*v;
   }
   return sum/total;
 }
 float luma(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
 // Compare depth slopes on opposite sides so a flat tilted plane
 // doesn't darken itself, and reject unrelated foreground silhouettes.
 float horizon(vec2 offset,float d,float r){
  float h=d-distanceAt(at+offset);
  return h*inversesqrt(r*r+h*h)*(1.-smoothstep(.36,1.6,abs(h)));
 }
 void main(){
  // Bend only the narrow pressure front. Keep the point of contact
  // sharp and use the same displaced UV for depth, color and occlusion.
  vec2 aspect=vec2(pixel.y/pixel.x,1.);
  vec2 deltaUV=(st-pulse.xy)*aspect;
  float radius=length(deltaUV);
  float q=(radius-(.018+.37*pulse.z))/.041;
  float pressure=pulse.w*exp(-q*q)*pow(1.-pulse.z,2.);
  vec2 radial=deltaUV/max(.008,radius)/aspect;
  at=st+radial*pressure*.012;
  if(biome<.5&&quality>0.){
    float heat=smoothstep(9.,32.,distanceAt(st));
    float distortion=sin(203.*st.y+seconds*1.8+4.*sin(27.*st.x-seconds))+.45*sin(419.*st.y-seconds*3.1);
    at.y+=heat*distortion*.00126;
  }
  vec3 c=sampleAt(at);
  vec2 dx=vec2(pixel.x,0.),dy=vec2(0.,pixel.y);
  vec3 a=sampleAt(at-dx),b=sampleAt(at+dx),e=sampleAt(at-dy),f=sampleAt(at+dy);
  float h=abs(luma(a-b)),v=abs(luma(e-f));
  if(max(h,v)>.037){
    vec2 along=normalize(vec2(luma(e-f),luma(b-a)))*pixel;
    c=mix(c,.5*(sampleAt(at+along*.84)+sampleAt(at-along*.84)),.66);
  }
  if(pressure>.012){
    c.r=mix(c.r,sampleAt(at+.004*radial).r,pressure);
    c.b=mix(c.b,sampleAt(at-.004*radial).b,pressure);
    c+=vec3(.094,.07,.046)*pressure;
  }
  float d=distanceAt(at);
  c=lensBlur(c,d);
  if(quality>0.){
    vec3 correction=resolve(at,d);
    c=max(vec3(0.),c+correction*mix(1.,.48,smoothstep(focus*1.23,focus*1.92,d)*clamp(aperture,0.,1.)));
  }
  if(d<85.){
   float ao=0.;
   vec2 spoke=vec2(.89,.46);
   for(int i=0;i<8;i++){
    float radius=(1.55+float(i*i)*.72)*min(1.,23./d);
    vec2 delta=spoke*pixel*radius;
    float scale=.728*radius*pixel.y*d;
    ao+=max(0.,horizon(delta,d,scale)+horizon(-delta,d,scale)-.065);
    spoke=mat2(-.737,.676,-.676,-.737)*spoke;
   }
   float soft=smoothstep(focus*1.21,focus*1.74,d)*clamp(aperture,0.,1.);
   c*=mix(max(.39,1.-ao*.135),1.,soft);
  }
  vec4 haze=texture2D(mist,at);
  vec3 glow=haze.rgb;
  vec2 screen=st-.5;
  vec3 solar=biome<.5?vec3(1.,.62,.32):biome<1.5?vec3(.87,.91,1.):vec3(1.,.79,.39);
  solar=mix(solar,vec3(1.,.39,.095),dusk);
  float bright=luma(c);
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  vec2 path=sunUV.xy-st;
  c+=solar*haze.a*sunUV.z*(.019/(.54+dot(path,path)));
  vec3 shadows=biome<.5?vec3(.76,.83,.95):biome<1.5?vec3(.69,.8,.97):vec3(.68,.85,.91);
  c*=mix(shadows,vec3(1.),smoothstep(.005,.46,bright));
  if(quality==0.)c+=solar*min(.121,.0024*d)*smoothstep(6.,28.,d);
  else{
    // Split the toe and shoulder in scene-linear space before the display transform.
    vec3 tint=biome<.5?vec3(.77,.86,1.04):biome<1.5?vec3(.65,.84,1.1):vec3(.58,.84,.89);
    c*=mix(tint,vec3(1.08,1.03,1.),smoothstep(.018,.45,luma(c)));
    c+=glow*(.038+.046*dusk);
    c+=dusk*vec3(.012,.017,.033)*(1.-smoothstep(.0,.35,luma(c)));
    c*=1.06-.19*dot(screen,screen);
  }
  c=(c+glow*.018)*(1.068-.74*dot(screen,screen));
  c=mix(vec3(luma(c)),c,.975);
  gl_FragColor=vec4(max(c*exp2(stops),0.),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb=clamp((gl_FragColor.rgb-.43)*1.085+.43+.012*(grain-.5),0.,1.);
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
    haze.setSize(glow.width, glow.height);
    const factor = [0.05, 0.29, 0.44, 0.62][quality.value];
    air.setSize(Math.ceil(px.x * factor), Math.ceil(px.y * factor));
    lowPixel.value.set(1 / air.width, 1 / air.height);
    px.set(1 / px.x, 1 / px.y);
  }
  return {
    dusk,
    solar,
    aperture,
    stops,
    hdr,
    // Restore every live target and camera parameter after supersampling.
    // Accumulate only synchronous renders of the frozen scene. Orbit damping
    // and simulation time cannot advance between samples.
    photo(draw: () => void) {
      const out = document.createElement("canvas");
      const ctx = out.getContext("2d", { alpha: false });
      if (!ctx) throw Error("Canvas unavailable");
      const previous = ratio,
        saved = camera.projectionMatrix.clone();
      const size = innerWidth < 760 ? 1920 : 2560;
      try {
        resolution(
          Math.min(
            size / Math.max(innerWidth, innerHeight),
            Math.sqrt(4608000 / (innerWidth * innerHeight)),
          ),
        );
        out.width = renderer.domElement.width;
        out.height = renderer.domElement.height;
        for (let i = 0; i < 8; i++) {
          camera.projectionMatrix.elements[8] =
            saved.elements[8] + ((((i * 5) % 8) - 3.5) * 0.25) / out.width;
          camera.projectionMatrix.elements[9] =
            saved.elements[9] + ((i - 3.5) * 0.25) / out.height;
          camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
          draw();
          ctx.globalAlpha = 1 / (i + 1);
          ctx.drawImage(renderer.domElement, 0, 0);
        }
        return out;
      } finally {
        camera.projectionMatrix.copy(saved);
        camera.projectionMatrixInverse.copy(saved).invert();
        resolution(previous);
        draw();
      }
    },
    quality() {
      return quality.value;
    },
    setQuality(n: number) {
      meter?.clear();
      quality.value = hdr && Number.isInteger(n) && n >= 0 && n <= 3 ? n : 0;
      status.quality = String(quality.value);
      frames = elapsed = 0;
      this.resize();
      warm();
    },
    resize() {
      limit = Math.min(
        Math.max(devicePixelRatio, quality.value === 3 ? 1.38 : 1),
        [1, 1.5, 1.8, 2][quality.value],
        Math.sqrt(
          [1350000, 2100000, 2820000, 4500000][quality.value] /
            (innerWidth * innerHeight),
        ),
      );
      resolution(limit);
    },
    shock(t: number, events?: Strike[]) {
      const u = pulse.value.set(0, 0, 0, 0);
      if (!events) return;
      camera.updateMatrixWorld();
      let best = 0;
      for (const e of events) {
        if (e.hit.launch > t) break;
        const age = t - e.contact;
        if (
          age < 0 ||
          age > 0.31 ||
          !e.primary ||
          !e.landed ||
          (!e.hit.finish && !e.hit.technique && e.strength < 0.8)
        )
          continue;
        hit.set(e.x, e.y, e.z);
        const d = hit.distanceTo(camera.position);
        if (d > 23) continue;
        hit.project(camera);
        if (Math.abs(hit.x) > 1 || Math.abs(hit.y) > 1 || Math.abs(hit.z) > 1)
          continue;
        const power = Math.min(
          1,
          (e.hit.finish ? 1 : 0.22 + 0.84 * e.strength) *
            Math.min(1, 7 / d) *
            (e.hit.finish || e.hit.technique ? 1 : 0.47),
        );
        if (power * (0.31 - age) <= best) continue;
        best = power * (0.31 - age);
        u.set(hit.x * 0.5 + 0.5, hit.y * 0.5 + 0.5, age / 0.31, power);
      }
    },
    draw(
      s: T.Scene,
      dt: number,
      distance: number,
      map: number,
      sun: T.DirectionalLight,
      time: number,
      replay?: Replay,
    ) {
      focus.value = distance;
      biome.value = map;
      const dir = sunUV.value.copy(solar.value);
      const dot = dir.dot(camera.getWorldDirection(axis));
      dir.add(camera.position).project(camera);
      dir.set(
        dir.x * 0.5 + 0.5,
        dir.y * 0.5 + 0.5,
        T.MathUtils.smoothstep(dot, 0.59, 0.985),
      );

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
      meter?.poll();
      meter?.begin("scene");
      renderer.setRenderTarget(world);
      renderer.render(s, camera);
      meter?.end();
      if (quality.value > 0) {
        meter?.begin("lighting");
        seconds.value = time;
        lensSize.value.set(
          1 / camera.projectionMatrix.elements[0],
          1 / camera.projectionMatrix.elements[5],
        );
        toWorld.value.setFromMatrix4(camera.matrixWorld);
        sunDepth.value = sun.shadow.map!.depthTexture;
        lightSpace.value.copy(sun.shadow.matrix);
        const active = s.children
          .filter(
            (o): o is T.PointLight =>
              o instanceof T.PointLight && o.intensity > 0,
          )
          .sort((a, b) => b.intensity - a.intensity);
        for (let i = 0; i < 2; i++) {
          const l = active[i];
          if (!l) {
            lights.value[i].set(0, 0, 0, 0);
            continue;
          }
          lights.value[i].set(
            l.position.x,
            l.position.y,
            l.position.z,
            Math.min(39, l.intensity * 0.17),
          );
          hues.value[i].copy(l.color);
        }
        let slot = 0;
        if (replay)
          for (let k = replay.wrecks.length - 1; k >= 0 && slot < 2; k--) {
            const w = replay.wrecks[k],
              age = time - w.time;
            if (age > 0 && age < 2.9)
              plumes.value[slot++].set(
                w.x,
                Math.max(0.7, w.y * 0.46) + age * 0.63,
                w.z,
                age,
              );
          }
        if (replay)
          for (let k = replay.failures.length - 1; k >= 0 && slot < 3; k--) {
            const e = replay.failures[k],
              age = time - e.time;
            if (age < 0 || age > 2.9 || e.kind === "tree" || e.kind === "rock")
              continue;
            plumes.value[slot++].set(
              e.x,
              Math.min(e.h * 0.37, 1.37) + 0.82 * age,
              e.z,
              age,
            );
          }
        while (slot < 3) plumes.value[slot++].set(0, 0, 0, 0);
        renderer.setRenderTarget(air);
        quad.material = lighting;
        renderer.render(scene, lens);
      }
      meter?.end();
      meter?.begin("bloom");
      renderer.setRenderTarget(glow);
      quad.material = extract;
      renderer.render(scene, lens);
      renderer.setRenderTarget(haze);
      quad.material = scatter;
      renderer.render(scene, lens);
      meter?.end();
      meter?.begin("lens");
      renderer.setRenderTarget(null);
      quad.material = finish;
      renderer.render(scene, lens);
      meter?.end();
    },
  };
}
