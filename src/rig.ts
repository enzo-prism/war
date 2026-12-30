import * as T from "three";
import { heights } from "./models";

// Separate triangles at anatomical seams so a severed limb never stretches
// vertices still attached to the torso. The walking pose uses smooth weights.
export function seams(source: T.BufferGeometry, k: number) {
  const g = source.clone(),
    index = g.index!,
    p = g.attributes.position,
    h = heights[k];
  const groups = new Map<number, number>(),
    vertices: number[] = [],
    bones: number[] = [],
    faces: number[] = [];
  for (let i = 0; i < index.count; i += 3) {
    const tri = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
    let x = 0,
      y = 0,
      z = 0;
    for (const j of tri) {
      x += p.getX(j);
      y += p.getY(j);
      z += p.getZ(j);
    }
    x /= 3 * h;
    y /= 3 * h;
    z /= 3 * h;
    let region = 0;
    if (k === 5 || k === 11) region = y > 0.58 ? 1 : Math.abs(x) > 0.31 ? 2 : 0;
    else if (k === 10) region = Math.abs(x) > 0.185 ? 2 : 0;
    else if ([3, 9, 16, 17].includes(k)) region = y < 0.27 ? 3 : 0;
    else if (
      (k === 15 && x < -0.18) ||
      (k === 4 && (x < -0.173 || (x < -0.065 && z < -0.128)))
    )
      region = 2;
    else if (y > 0.86) region = 1;
    else if (Math.abs(x) > (k === 8 ? 0.145 : 0.109) && y > 0.32) region = 2;
    else if (y < 0.345) region = 3;
    const bone = region === 0 ? 0 : region * 2 + (x > 0 ? 1 : 0);
    for (const j of tri) {
      const key = j * 10 + bone;
      if (!groups.has(key)) {
        groups.set(key, vertices.length);
        vertices.push(j);
        bones.push(bone);
      }
      faces.push(groups.get(key)!);
    }
  }
  for (const [name, a] of Object.entries(g.attributes)) {
    const arr = new Float32Array(vertices.length * a.itemSize);
    vertices.forEach((id, j) => {
      for (let l = 0; l < a.itemSize; l++)
        arr[j * a.itemSize + l] = a.getComponent(id, l);
    });
    g.setAttribute(name, new T.BufferAttribute(arr, a.itemSize));
  }
  g.setIndex(faces);
  g.setAttribute("boneId", new T.Float32BufferAttribute(bones, 1));
  return g;
}
export function rig(
  material: T.Material,
  k: number,
  s: number,
  poses: T.DataTexture,
) {
  const h = heights[k].toFixed(3);
  material.customProgramCacheKey = () => "rig-v3-" + k + "-" + s;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.ragdolls = { value: poses };
    shader.vertexShader =
      `
  uniform highp sampler2D ragdolls;
  vec4 joint(int i){return texelFetch(ragdolls,ivec2(i,gl_InstanceID),0);}
  vec3 alignBone(vec3 p,vec3 a,vec3 b){
    a=normalize(a);b=normalize(b);
    vec3 axis=cross(a,b);
    return p+cross(axis,p)+cross(axis,cross(axis,p))/max(.001,1.+dot(a,b));
  }
  attribute vec4 movement;
  attribute vec4 action;
  attribute float boneId;
  varying float tint;
  varying float damage;
  mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
  ` +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
  vec3 v=position/${h};
  const int kind=${k};
  float walk=movement.x, run=movement.y, swing=movement.z, idle=movement.w;
  float age=action.x, seed=action.y, recoil=action.z;
  float side=sign(v.x);
  float stride=sin(walk)*run;
  float hip=.489;
  float arm=smoothstep(.072,.128,abs(v.x))*smoothstep(.31,.51,v.y)*(1.-smoothstep(.754,.88,v.y));
  float lower=1.-smoothstep(.37,.525,v.y);
  tint=0.;
  damage=action.w;
  if(kind==5){
    v.z-=recoil*.12*smoothstep(.49,.65,v.y);
    tint=smoothstep(.36,.39,v.y)*(1.-smoothstep(.46,.49,v.y));
  }else if(kind==11){
    float lever=smoothstep(.45,.62,v.y)*(1.-smoothstep(.02,.094,abs(v.x)));
    v.yz=vec2(.61,-.147)+turn(-1.43*swing*lever)*(v.yz-vec2(.61,-.147));
  }else if(kind==10){
    float wing=smoothstep(.081,.23,abs(v.x))*smoothstep(.26,.55,v.y);
    v.xy=vec2(side*.09,.583)+turn(side*wing*(idle*.53-.28))*(v.xy-vec2(side*.09,.583));
    v.x+=idle*.098*smoothstep(.26,.67,-v.z);
    tint=.21+.32*wing;
  }else if(kind==3||kind==9||kind==17){
    float limb=1.-smoothstep(.27,.47,v.y);
    if(kind==3&&v.x<-.06)limb*=1.-smoothstep(.08,.18,v.z);
    v.yz=vec2(.36,0.)+turn(side*sign(v.z)*stride*limb*.49)*(v.yz-vec2(.36,0.));
    v.y+=run*limb*abs(sin(walk))*.044;
    if(kind==3)v.z+=swing*.11*smoothstep(.59,.94,v.y);
  }else if(kind==8){
    float fist=smoothstep(.125,.26,abs(v.x))*(1.-smoothstep(.55,.91,v.y));
    v.yz=vec2(.686,.17)+turn((-swing*1.18+side*stride*.33)*fist)*(v.yz-vec2(.686,.17));
  }else if(kind!=16){
    float knee=max(0.,cos(walk)*side)*run;
    v.yz=vec2(.235,0.)+turn(.72*knee*(1.-smoothstep(.15,.26,v.y)))*(v.yz-vec2(.235,0.));
    v.yz=vec2(hip,0.)+turn(-side*stride*lower*.56)*(v.yz-vec2(hip,0.));
    v.y+=lower*run*.03*abs(sin(walk));
    float bend=side*stride*.26;
    if(kind==6||kind==7||kind==12){
     float forearm=1.-smoothstep(.578,.697,v.y);
     v.yz=vec2(.63,0.)+turn(-1.38*arm*forearm)*(v.yz-vec2(.63,0.));
     v.x-=side*arm*forearm*.086;
     bend=-.29-recoil*.17;
    }else if(kind==2){
     bend=-.34-swing*.76;v.z+=swing*.12*arm;
    }else if(kind==15||kind==1){
     bend=-.12;v.z+=arm*swing*.165;
    }else{
     bend=kind==4?0.:bend-(side<0.?(.44+swing*1.2):.12);
    }
    v.yz=vec2(.774,.01)+turn(arm*bend)*(v.yz-vec2(.774,.01));
    v.xz=turn(smoothstep(.38,.72,v.y)*(.076*stride+swing*(kind==13?1.1:.185)))*v.xz;
    v.y+=idle*.005*smoothstep(.5,.81,v.y);
    tint=.69*arm*(1.-smoothstep(.053,.079,abs(v.y-.697)));
  }
  // Keep equipment extending beyond a hand in its grip's local frame.
  if(kind==4){
    vec3 rest=position/${h};
    // The sculpted club shares a shoulder with the torso. Rotate both as
    // one piece, blending only through the waist, away from the handle.
    float grip=1.-smoothstep(-.235,-.157,rest.x);
    float torso=max(grip,smoothstep(.41,.66,rest.y));
    vec3 upper=rest;
    upper.yz=vec2(.635,.02)+turn(-.13+.59*swing)*(rest.yz-vec2(.635,.02));
    upper.xz=turn(.15*stride+.51*swing)*upper.xz;
    upper.y+=.005*idle;
    v=mix(v,upper,torso);
  }else if(kind==15){
    vec3 spear=position/${h};
    float grip=1.-smoothstep(-.183,-.122,spear.x);
    spear.yz=vec2(.557,0.)+turn(.36+1.087*swing)*(spear.yz-vec2(.557,0.));
    spear.z+=swing*.208;
    v=mix(v,spear,grip);
  }
  if(age>0.&&seed<0.){
    vec3 rest=position/${h};
    vec3 hip0=vec3(0.,.462,0.), chest0=vec3(0.,.798,0.);
    vec3 a=joint(0).xyz, b=joint(1).xyz;
    vec3 fallen=a+alignBone(rest-hip0,chest0-hip0,b-a);
    if(boneId>=2.&&boneId<4.){
      fallen=joint(2).xyz+alignBone(rest-vec3(0.,.93,0.),chest0-hip0,joint(2).xyz-b);
    }else if(boneId>=4.){
      bool armPart=boneId<6.;
      float ss=mod(boneId,2.)==0.?-1.:1.;
      vec3 origin=armPart?chest0:hip0;
      vec3 end=armPart?vec3(ss*.164,.453,.061):vec3(ss*.087,.063,0.);
      vec4 tip=joint(int(boneId)-1);
      vec3 axis=tip.xyz-(armPart?b:a);
      vec3 offset=alignBone(rest-end,end-origin,axis);
      if(tip.w>.5)offset.xz=turn(min(1.5,age)*9.)*offset.xz;
      fallen=tip.xyz+offset;
    }
    fallen.y=max(.009,fallen.y);
    v=mix(v,fallen,smoothstep(0.,.128,age));
  }else if(age>0.&&boneId>0.&&(kind==5||kind==11||kind==10)){
    bool machine=kind==5||kind==11;
    float a=seed*23.71+boneId*1.69;
    float part=floor(boneId*.5);
    bool detach=machine||(part>1.5&&fract(sin(a)*47.43)<.24);
    float u=clamp(age*2.4,0.,1.);
    vec3 pivot=vec3(side*.11,part<1.5?.85:part<2.5?.74:.34,0.);
    float r=detach?min(1.05,age)*7.4:u*.744;
    v.yz=pivot.yz+turn(sin(a)*r)*(v.yz-pivot.yz);
    v.xz=pivot.xz+turn(cos(a)*r)*(v.xz-pivot.xz);
    if(detach){
     float t=min(1.2,age);
     float lift=max(0.,5.89*t-4.905*t*t);
     v.x+=cos(a)*t*1.34;
     if(machine){
       v.y=mix(v.y,.093,smoothstep(.68,1.2,t))+lift*.56;
       v.z+=sin(a)*t*.89;
     }else{
       v.y+=sin(a)*t*.89;
       v.z+=lift*.53;
     }
    }
  }
  vec3 transformed=v*${h};
  `,
      );
    if (material instanceof T.MeshStandardMaterial) {
      shader.fragmentShader =
        "varying float tint; varying float damage;\n" +
        shader.fragmentShader.replace(
          "#include <map_fragment>",
          `
   #include <map_fragment>
   vec3 base=diffuseColor.rgb;
   float lum=dot(base,vec3(.299,.587,.114));
   vec3 team=${s ? "vec3(1.,.039,.019)" : "vec3(.021,.205,1.)"};
   float sat=max(max(base.r,base.g),base.b)-min(min(base.r,base.g),base.b);
   float mask=${[0, 1, 3, 13, 15, 16].includes(k) ? "smoothstep(.17,.42,sat)" : k === 2 ? "smoothstep(.0,.045,base.g-base.r)" : "0."};
   diffuseColor.rgb=mix(base,team*(lum*1.89+.052),clamp(mask+tint,0.,1.));
   diffuseColor.rgb*=1.-.34*damage;
   `,
        );
    }
  };
}
