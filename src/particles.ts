import * as T from "three";
import { seeded, type Replay } from "./battle.ts";

// Analytic advection. The particle index and the absolute battle clock
// completely specify the position, including after a backward camera seek.
export function weatherParticles(
  map: number,
  clock: { value: number },
  field: T.Texture,
) {
  const random = seeded(6471 + map),
    count = [16600, 34800, 13400][map];
  const geo = new T.BufferGeometry(),
    p = new Float32Array(count * 3);
  for (let i = 0; i < p.length; i++) p[i] = random();
  geo.setAttribute("position", new T.BufferAttribute(p, 3));
  const blasts = Array.from({ length: 4 }, () => new T.Vector4());
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { clock, blasts: { value: blasts }, field: { value: field } },
    defines: { BIOME: map },
    vertexShader: `
  uniform float clock;uniform vec4 blasts[4];uniform sampler2D field;
  varying vec4 shade;varying float angle;
  void main(){
   float seed=position.x*791.+position.y*1789.;
   float size=.35+.65*fract(seed);
   vec3 p=(position-.5)*vec3(51.,19.,51.);
   vec2 wind=vec2(.71,.42);
   #if BIOME==1
    p.y=mod(p.y-clock*(.63+size*.86),19.);
    p.xz+=wind*clock*size*1.39;
    vec3 color=vec3(1.33,1.49,1.72);
    float alpha=.68;
   #elif BIOME==2
    p.y=mod(p.y-clock*.27*size,14.);
    p.xz+=wind*clock*.37;
    vec3 color=mix(vec3(.23,.37,.031),vec3(2.58,1.9,.57),step(.59,size));
    float alpha=.56;
   #else
    p.y=mod(p.y,8.);
    p.y=p.y*p.y*.126;
    p.xz+=wind*clock*2.12;
    vec3 color=vec3(1.42,.85,.37);
    float alpha=.36;
   #endif
   p.xz=mod(p.xz+25.5,51.)-25.5;
   float a=seed+clock*(.61+size);
   p.xz+=.3*vec2(sin(a),cos(a*.82))+.53*sin(p.z*.67+clock*.71)*wind;
   vec4 track=texture2D(field,.5+p.xz/44.);
   float gust=track.a*track.r*(1.-smoothstep(.02,2.2,p.y));
   p.xz+=gust*(track.gb-.5)*3.4;
   p.y+=.12*sin(a*1.43)+gust*.74;
   for(int i=0;i<4;i++){
     vec4 b=blasts[i];
     if(b.w<=0.)continue;
     vec3 delta=p-b.xyz;
     float d=length(delta);
     float force=(1.-smoothstep(1.,6.,d))*smoothstep(0.,.59,b.w)*(1.-smoothstep(.59,2.65,b.w));
     p+=force*(delta*.78+vec3(.31,.86+size*1.84,-.28));
     color+=force*vec3(.91,.62,.23);
   }
   vec4 eye=modelViewMatrix*vec4(p,1.);
   float d=-eye.z;
   alpha*=smoothstep(.51,2.3,d)*(1.-smoothstep(16.,38.,d))*smoothstep(.0,.21,p.y);
   angle=a;
   shade=vec4(color,alpha*(.55+.45*size));
   gl_PointSize=clamp((BIOME==1?28.:18.)*size/max(.1,d),1.,17.);
   gl_Position=projectionMatrix*eye;
  }`,
    fragmentShader: `
   varying vec4 shade;varying float angle;
   void main(){
    vec2 p=gl_PointCoord*2.-1.;
    float s=sin(angle),c=cos(angle);
    p=mat2(c,s,-s,c)*p;
    if(BIOME==2)p.x*=1.92;
    float f=1.-smoothstep(.08,1.,dot(p,p));
    gl_FragColor=vec4(shade.rgb,shade.a*f);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`,
  });
  const mesh = new T.Points(geo, mat);
  mesh.frustumCulled = false;
  return {
    mesh,
    update(t: number, q: number, r?: Replay) {
      geo.setDrawRange(0, Math.floor(count * [0.11, 0.48, 0.83, 1][q]));
      let index = 0;
      if (r)
        for (let k = r.dents.length - 1; k >= 0 && index < 4; k--) {
          const d = r.dents[k],
            age = t - d.time;
          if (age < 0) continue;
          if (age >= 2.65) break;
          blasts[index++].set(d.x, 0.23, d.z, age);
        }
      while (index < 4) blasts[index++].set(0, 0, 0, 0);
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}
