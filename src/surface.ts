import * as T from "three";
import { span } from "./disturbance";
import { seeded } from "./battle.ts";

const noise = `
float hash(vec2 p){vec3 a=fract(p.xyx*.1031); a+=dot(a,a.yzx+33.33); return fract((a.x+a.y)*a.z);}
float terrainNoise(vec2 p){
 vec2 i=floor(p), f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}
`;
export function surface(
  mat: T.MeshStandardMaterial,
  idx: number,
  color: T.Texture,
  normals: T.Texture,
  field: T.Texture,
  time: { value: number },
) {
  mat.customProgramCacheKey = () => "floor" + idx;
  mat.onBeforeCompile = (s) => {
    s.uniforms.drift = time;
    s.uniforms.tracks = { value: field };
    s.vertexShader =
      "varying vec2 floorPos;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
      floorPos=(modelMatrix*vec4(position,1.)).xz;`,
      );
    s.fragmentShader = "varying vec2 floorPos;\n" + s.fragmentShader;
    s.uniforms.detail = { value: color };
    s.uniforms.rough = { value: normals };
    s.fragmentShader =
      noise +
      `
   uniform sampler2D detail,rough,tracks;
   uniform float drift;
  ` +
      s.fragmentShader
        .replace(
          "#include <map_fragment>",
          `
    #include <map_fragment>
    vec2 footprintUV=.5+floorPos/${span.toFixed(1)};
    vec4 printField=texture2D(tracks,footprintUV);
    vec2 q=vMapUv*8.;
    float ridge=terrainNoise(q*.22);
    float dust=terrainNoise(q*1.59+ridge);
    float strata=.47*ridge+.29*dust+.24*terrainNoise(q*.076);
    vec2 patchUV=vMapUv*2.35+.078*vec2(ridge,dust);
    ${
      idx === 1
        ? `float lane=dot(floorPos,vec2(.123,-.292))+.56;
     patchUV.x=clamp(lane+.5,.04,.96);
     patchUV.y=dot(floorPos,vec2(.292,.123));
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.94,.96,1.),.42);`
        : ""
    }
    vec3 patchColor=texture2D(detail,patchUV).rgb;
    float blend=smoothstep(.325,.707,strata+.132*(patchColor.r-.28));
    ${idx === 1 ? "blend=(1.-smoothstep(.41,.49,abs(lane)))*(.34+.45*blend);" : ""}
    patchColor*=${["vec3(1.12,.72,.59)", "vec3(.83,.95,1.1)", "vec3(.78,.94,.68)"][idx]};
    diffuseColor.rgb=mix(diffuseColor.rgb,patchColor,blend);
    float stamp=printField.r*(.71+.29*dust);
    diffuseColor.rgb*=1.-stamp*${idx === 1 ? ".28" : ".37"};
    diffuseColor.rgb+=printField.a*stamp*vec3(.045,.028,.013);
    float cloud=terrainNoise(q*.073+vec2(drift*.029,1.));
    diffuseColor.rgb*=mix(.74,1.14,smoothstep(.24,.71,cloud))*(.75+.38*ridge+.14*dust);
   `,
        )
        .replace(
          "#include <normal_fragment_maps>",
          T.ShaderChunk.normal_fragment_maps.replace(
            "mapN.xy *= normalScale;",
            `
    vec3 grit=texture2D(rough,patchUV).xyz*2.-1.;
    mapN=normalize(mix(mapN,grit,blend));
    mapN.xy*=normalScale;
    vec2 off=vec2(.00195,0.);
    vec2 rim=vec2(texture2D(tracks,footprintUV+off).r-texture2D(tracks,footprintUV-off).r,
                 texture2D(tracks,footprintUV+off.yx).r-texture2D(tracks,footprintUV-off.yx).r);
    mapN.xy+=vec2(rim.x,-rim.y)*.52;
    roughnessFactor=clamp(roughnessFactor-.32*stamp${idx === 1 ? "-.26*ridge" : ""},.23,1.);
   `,
          ),
        );
  };
}
export function cliff(
  mat: T.MeshStandardMaterial,
  idx: number,
  albedo: T.Texture,
  relief: T.Texture,
) {
  mat.customProgramCacheKey = () => "stone" + idx;
  mat.onBeforeCompile = (s) => {
    s.uniforms.rock = { value: albedo };
    s.uniforms.relief = { value: relief };
    s.vertexShader =
      "varying vec3 rockPos;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
  rockPos=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;`,
      );
    s.fragmentShader =
      noise +
      `uniform sampler2D rock,relief;
  varying vec3 rockPos;
  vec3 triPlanar(sampler2D tex,vec3 p,vec3 w){
   return texture2D(tex,p.zy).rgb*w.x+texture2D(tex,p.xz).rgb*w.y+texture2D(tex,p.xy).rgb*w.z;
  }
  ` +
      s.fragmentShader
        .replace(
          "#include <map_fragment>",
          `
    #include <map_fragment>
    vec3 n=normalize(vNormal*mat3(viewMatrix));
    vec3 weight=pow(abs(n),vec3(5.));
    weight/=dot(weight,vec3(1.));
    vec3 rp=rockPos*.209;
    float ridge=terrainNoise(rp.xz+rp.y);
    float terrace=terrainNoise(vec2(rp.y*7.+ridge,rp.z*.68+rp.x*.33));
    vec3 grain=triPlanar(rock,rp,weight);
    vec3 baseTone=${["vec3(1.02,.397,.196)", "vec3(.66,.7,.84)", "vec3(.63,.76,.5)"][idx]};
    diffuseColor.rgb=(diffuseColor.rgb*.29+grain*baseTone*1.13)*(.53+ridge*.32+terrace*.62);
    ${idx === 1 ? "diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.89,.99),smoothstep(.23,.64,n.y+.24*(ridge-.55)));" : ""}
   `,
        )
        .replace(
          "#include <normal_fragment_maps>",
          `
    vec2 rough=triPlanar(relief,rp,weight).xy*2.-1.;
    vec3 bump=vec3(rough.x*(weight.z+weight.y),rough.y*(weight.z+weight.x),rough.x*weight.x+rough.y*weight.y);
    normal=normalize(normal+mat3(viewMatrix)*bump*.65);
   `,
        );
  };
}
// Bent, tapered strips with dark roots, wind and variation between clumps.
export function scrub(
  idx: number,
  elev: (x: number, z: number) => number,
  time: { value: number },
) {
  const r = seeded(991 + idx),
    g = new T.BufferGeometry(),
    v: number[] = [],
    c: number[] = [],
    faces: number[] = [];
  const root = new T.Color([0x553320, 0x635244, 0x182818][idx]);
  const tip = new T.Color([0xffda7c, 0xe8edf6, 0x9bc944][idx]);
  for (let i = 0; i < 22; i++) {
    const a = r() * 6.28,
      h = 0.32 + 0.62 * r(),
      lean = 0.16 + 0.75 * r(),
      x = Math.cos(a),
      z = Math.sin(a),
      base = v.length / 3;
    for (let j = 0; j < 3; j++) {
      const u = j / 2,
        dist = 0.045 + lean * (0.24 + u * u * 0.68),
        w = (0.038 + 0.048 * r()) * (1 - u * 0.94) * (idx === 2 ? 1.54 : 0.62);
      const col = root.clone().lerp(tip, u * (0.51 + r() * 0.49));
      for (const sign of [-1, 1]) {
        v.push(x * dist + z * w * sign, h * u, z * dist - x * w * sign);
        c.push(col.r, col.g, col.b);
      }
      const b = base + j * 2;
      if (j) faces.push(b - 2, b - 1, b, b, b - 1, b + 1);
    }
  }
  g.setAttribute("position", new T.Float32BufferAttribute(v, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
  g.setIndex(faces);
  g.computeVertexNormals();
  const mat = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  mat.onBeforeCompile = (s) => {
    s.uniforms.time = time;
    s.vertexShader =
      "uniform float time;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `
   vec3 transformed=position;
   transformed.x+=position.y*position.y*(.168*sin(instanceMatrix[3].x+time*1.9)+.077*sin(position.z+time*3.31));
  `,
      );
  };
  const count = [1370, 550, 2450][idx],
    mesh = new T.InstancedMesh(g, mat, count);
  const p = new T.Object3D();
  let x = 0,
    z = 0;
  for (let i = 0; i < count; i++) {
    if (i % 7 === 0) {
      const a = r() * 6.283,
        d = 10.2 + 24 * r() ** 1.7;
      x = d * Math.cos(a);
      z = d * Math.sin(a);
    }
    const xx = x + (r() - 0.5) * 3.8,
      zz = z + (r() - 0.5) * 3.8;
    const h =
      (idx === 2 ? 1.06 : idx === 1 ? 0.44 : 0.52) *
      (0.22 + r() ** 2) *
      Math.min(1, Math.max(0.27, (Math.hypot(xx, zz) - 9) * 0.14));
    p.position.set(xx, elev(xx, zz) - 0.056, zz);
    p.scale.set(h * 1.26, h, h * 1.26);
    p.rotation.y = r() * 6.28;
    p.updateMatrix();
    mesh.setMatrixAt(i, p.matrix);
    mesh.setColorAt(i, new T.Color().setScalar(0.43 + r() * 0.57));
  }
  mesh.receiveShadow = true;
  return mesh;
}
