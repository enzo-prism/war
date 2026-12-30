import { scars } from "./scars";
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
  incidents: T.DataTexture,
) {
  const h = heights[k].toFixed(3);
  material.customProgramCacheKey = () => "rig-v3-" + k + "-" + s;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.incidents = { value: incidents };
    shader.uniforms.ragdolls = { value: poses };
    shader.vertexShader =
      `
  uniform highp sampler2D incidents;
  uniform highp sampler2D ragdolls;
  vec4 joint(int i){return texelFetch(ragdolls,ivec2(i,gl_InstanceID),0);}
  vec3 alignBone(vec3 p,vec3 a,vec3 b){
    a=normalize(a);b=normalize(b);
    vec3 axis=cross(a,b);
    return p+cross(axis,p)+cross(axis,cross(axis,p))/max(.001,1.+dot(a,b));
  }
  attribute vec4 movement;
  attribute vec4 action;
  attribute vec4 gesture;
  attribute vec4 grip;
  attribute vec4 palm;
  attribute float boneId;
  varying float woundRow;
  varying vec3 surfacePoint;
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
  float mid=kind==4?.043:kind==1?-.039:kind==0?.012:0.;
  float side=sign(v.x);
  if(kind==0||kind==1||kind==2||kind==4||kind==6||kind==7||kind==12||kind==13||kind==14||kind==15){
   float gap=mix(.018,.1,smoothstep(.1,.36,v.y));
   side=2.*smoothstep(mid-gap,mid+gap,v.x)-1.;
  }
  float stride=sin(walk)*run;
  float wind=gesture.x,finish=gesture.y,hand=gesture.z,defend=max(0.,gesture.w);
  float twist=(wind-.51*swing-finish)*hand;
  float load=swing-wind*.44;
  vec3 restPose=position/${h};
  woundRow=float(gl_InstanceID);surfacePoint=position;
  float hip=.419;
  float arm=smoothstep(.072,.128,abs(v.x))*smoothstep(.31,.51,v.y)*(1.-smoothstep(.754,.88,v.y));
  float lower=1.-smoothstep(.29,.458,v.y);
  tint=0.;
  damage=action.w;
  // Shared torso channels also drive the mechanical and animal rigs.
  vec4 movementPose=texelFetch(incidents,ivec2(10,gl_InstanceID),0);
  vec4 stancePose=texelFetch(incidents,ivec2(11,gl_InstanceID),0);
  vec4 balance=texelFetch(incidents,ivec2(25,gl_InstanceID),0);
  vec4 pace=texelFetch(incidents,ivec2(26,gl_InstanceID),0);
  float roll=movementPose.w*movementPose.z, pitch=movementPose.w*stancePose.x;
  float kneeLift=movementPose.w*stancePose.y;
  if(kind==5){
    float swivel=smoothstep(.46,.61,v.y);
    v.xz=turn(.23*roll*swivel)*v.xz;
    v.y+=pitch*.14*swivel*max(0.,v.z);
    v.y+=.033*balance.y*v.z+.022*balance.z*v.x;
    v.z-=recoil*.136*smoothstep(.49,.65,v.y);
    v.y+=.016*run*sin(walk*3.)+.008*wind*smoothstep(.58,.8,v.y);
    tint=smoothstep(.36,.39,v.y)*(1.-smoothstep(.46,.49,v.y));
  }else if(kind==11){
    float lever=smoothstep(.45,.62,v.y)*(1.-smoothstep(.02,.094,abs(v.x)));
    v.yz=vec2(.61,-.147)+turn((.21*wind-1.28*swing-.22*finish+.56*pitch)*lever)*(v.yz-vec2(.61,-.147));
  }else if(kind==10){
    float wing=smoothstep(.081,.23,abs(v.x))*smoothstep(.26,.55,v.y);
    v.xy=vec2(side*.09,.583)+turn(side*wing*(idle*.48-.34+.33*wind-.18*swing))*(v.xy-vec2(side*.09,.583));
    v.y+=side*roll*wing*.166;
    v.y+=balance.z*side*.19*wing;
    v.x+=roll*.19*smoothstep(.18,.52,v.z);
    v.x+=(idle*.111+twist*.167)*smoothstep(.26,.67,-v.z);
    v.y+=smoothstep(.12,.44,v.z)*(.056*wind-.127*swing);
    v.z+=swing*.066*smoothstep(.09,.4,v.z);
    tint=.21+.32*wing;
  }else if(kind==3||kind==9||kind==17){
    float limb=1.-smoothstep(.27,.47,v.y);
    if(kind==3&&v.x<-.06)limb*=1.-smoothstep(.08,.18,v.z);
    v.yz=vec2(.36,0.)+turn((sin(walk+side*.81)*run*.51*sign(v.z)-swing*(kind==9?.78:.27)*sign(v.z))*limb)*(v.yz-vec2(.36,0.));
    v.y+=run*limb*abs(sin(walk))*.044;
    v.y+=.12*limb*max(0.,kneeLift*side)*smoothstep(.04,.24,v.z);
    if(kind==3){
     v.xz=turn(.28*roll*smoothstep(.41,.62,v.y))*v.xz;
     float lance=1.-smoothstep(-.081,-.046,v.x);
     vec3 shaft=restPose;
     shaft.yz=vec2(.679,.051)+turn(.21+.64*wind+1.077*swing)*(shaft.yz-vec2(.679,.051));
     v=mix(v,shaft,lance*smoothstep(.42,.5,restPose.y));
     v.z+=swing*.083*smoothstep(.59,.94,v.y);
    }
    if(kind==9){
     v.y+=smoothstep(.19,.55,v.z)*(.088*wind-.073*swing);
     v.x+=smoothstep(.52,.96,-v.z)*(idle*.17+roll*.24-balance.z*.17);
     v.y-=.094*balance.y*smoothstep(.18,.55,v.y);
     v.yz=vec2(.53,.14)+turn((-.18*balance.x+.23*pace.w)*smoothstep(.16,.39,v.z))*(v.yz-vec2(.53,.14));
     v.xz=turn(.38*roll*smoothstep(.12,.51,v.z))*v.xz;
     v.z+=pitch*.21*limb*max(0.,side*hand);
    }
  }else if(kind==8){
    float fist=smoothstep(.119,.239,abs(v.x))*(1.-smoothstep(.49,.77,v.y));
    v.xz=turn(.33*roll*fist)*v.xz;
    float leading=grip.w>1.5?1.:step(0.,hand*side);
    float punch=grip.w>1.5?(-1.58*wind-.64*swing):(.48*wind-1.09*swing);
    v.yz=vec2(.686,.17)+turn((punch*leading+side*stride*.36-.28*(1.-leading)*wind)*fist)*(v.yz-vec2(.686,.17));
    v.xz=turn(.32*twist*smoothstep(.24,.75,v.y))*v.xz;
    tint=.6*(1.-smoothstep(.04,.062,abs(restPose.y-.5)))*smoothstep(.21,.26,abs(restPose.x));
  }else if(kind!=16){
    vec4 rootPose=texelFetch(incidents,ivec2(11,gl_InstanceID),0);
    vec4 chestPose=texelFetch(incidents,ivec2(10,gl_InstanceID),0);
    float drive=max(0.,side*rootPose.y)*chestPose.w;
    float knee=balance.y+.18*balance.x+max(0.,cos(walk)*side)*run+1.64*drive*(1.-rootPose.z);
    v.yz=vec2(.235,0.)+turn(.72*knee*(1.-smoothstep(.15,.26,v.y)))*(v.yz-vec2(.235,0.));
    v.yz=vec2(hip,0.)+turn((-side*stride*.56-1.27*drive-.38*balance.y-.07*balance.x)*lower)*(v.yz-vec2(hip,0.));
    v.y+=lower*run*.03*abs(sin(walk));
    float plant=side*(.057+.061*load)*lower*(1.-run);
    v.z+=plant;
    v.x+=side*.021*lower*(1.-run);
    float bend=side*stride*.26;

    bool ranged=kind==6||kind==7||kind==12;
    if(kind==15||kind==1||kind==0){
     float shield=smoothstep(.071,.159,restPose.x)*smoothstep(.29,.413,restPose.y);
     v.z+=shield*(.024*swing+.052*defend+.19*pitch);
     v.y+=shield*.063*defend;
    }
    if(kind==13&&restPose.y>.882&&restPose.z>.119)v.z-=.063;
    float torsoAngle=.049*stride+(kind==13?.38:kind==14?.32:kind==0?.174:.057)*twist;
    torsoAngle=mix(torsoAngle,.52*chestPose.z,chestPose.w);
    v.xz=turn(smoothstep(.38,.72,restPose.y)*torsoAngle)*v.xz;
    if(palm.w>0.){
      vec3 handPoint=grip.xyz/${h};
      if(ranged){
        handPoint+=side>0.?vec3(.013,-.039,.111):vec3(0.,-.036,-.064);
      }
      if(kind==2&&side>0.)handPoint+=vec3(.043,.011,-.143-.146*wind);
      vec3 shoulder=vec3(side*.129,.742,-.017);
      vec3 wrist0=palm.xyz;
      vec3 elbow0=mix(shoulder,wrist0,.51)+vec3(side*.015,0.,-.045);
      vec3 reach=handPoint-shoulder;
      vec3 pole=vec3(side*.68,-.81,-.28);
      vec3 axis=normalize(reach);
      vec3 elbow=shoulder+reach*.5+normalize(pole-axis*dot(axis,pole))*sqrt(max(.0006,.033-dot(reach,reach)*.25));
      float forearm=1.-smoothstep(elbow0.y-.046,elbow0.y+.041,restPose.y);
      vec3 bicep=shoulder+alignBone(restPose-shoulder,elbow0-shoulder,elbow-shoulder);
      vec3 sleeve=handPoint+alignBone(restPose-wrist0,wrist0-elbow0,handPoint-elbow);
      v=mix(v,mix(bicep,sleeve,forearm),palm.w);
    }else if(kind==14||kind==13){
      v.yz=vec2(.74,0.)+turn((.26*stride+.23*swing)*arm*max(0.,side))*(v.yz-vec2(.74,0.));
    }
    v.y-=smoothstep(.25,.73,v.y)*max(0.,-gesture.w)*.024;
    v.y+=idle*.005*smoothstep(.5,.81,v.y);
    float ribs=smoothstep(.31,.65,restPose.y);
    v.y-=.037*ribs*balance.y;
    v.x-=.026*ribs*balance.z;
    v.z+=.031*ribs*balance.w;
    tint=.69*arm*(1.-smoothstep(.053,.079,abs(v.y-.697)));
  }
  // The classic infantry meshes share the world-space foot targets.
  // Keep the sculpted seam at the pelvis and the boot sole on the floor.
  if((kind==0||kind==1||kind==2||kind==6||kind==7||kind==12||kind==13||kind==14||kind==15)&&restPose.y<.48){
    float signX=restPose.x<mid?-1.:1.;
    int leg=signX<0.?18:20;
    vec4 thigh=texelFetch(incidents,ivec2(leg,gl_InstanceID),0);
    if(thigh.w>0.){
      vec3 calf=texelFetch(incidents,ivec2(leg+1,gl_InstanceID),0).xyz;
      vec3 socket=vec3(mid+signX*.0545,.4715,0.);
      vec3 local=restPose-socket;
      vec3 down=vec3(0.,-1.,0.);
      vec3 knee=socket+.5*thigh.xyz;
      vec3 upper=socket+alignBone(local,down,thigh.xyz);
      vec3 shin=knee+alignBone(local-down*.214,down,calf);
      vec3 foot=knee+.5*calf+local-down*.4335;
      shin=mix(foot,shin,smoothstep(.06,.14,restPose.y));
      vec3 planted=mix(shin,upper,smoothstep(.215,.294,restPose.y));
      v=mix(v,planted,thigh.w*(1.-smoothstep(.32,.464,restPose.y))*smoothstep(.002,.038,abs(restPose.x-mid)));
    }
  }
  // Keep equipment extending beyond a hand in its grip's local frame.
  if(kind==4){
    vec3 rest=position/${h};
    // The sculpted club shares a shoulder with the torso. Rotate both as
    // one piece, blending only through the waist, away from the handle.
    float handle=smoothstep(.118,.205,-rest.x)*smoothstep(.004,.101,rest.z)*smoothstep(.21,.264,rest.y);
    float torso=max(handle,smoothstep(.36,.513,rest.y));
    vec3 upper=rest;
    upper.yz=vec2(.447,-.019)+turn(-.251*wind+.685*swing+.083*finish)*(rest.yz-vec2(.447,-.019));
    upper.xz=turn(.51*roll+.084*stride+.61*twist-.217*swing)*upper.xz;
    upper.y+=.005*idle-.078*finish;
    upper.z+=.145*swing;
    upper.y-=.075*swing;
    v=mix(v,upper,torso);
  }else if(kind==15){
    vec3 spear=position/${h};
    float gripMask=1.-smoothstep(-.179,-.106,spear.x);
    spear.yz=vec2(.557,0.)+turn(.39+.346*wind+1.17*swing-.54*pitch)*(spear.yz-vec2(.557,0.));
    spear.z+=swing*.21-wind*.099;
    v=mix(v,spear,gripMask);
  }
  if(age>=0.&&seed<0.){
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
      vec3 middle=joint(int(boneId)+3).xyz;
      vec3 bind=armPart?vec3(ss*.152,.611,-.022):vec3(ss*.073,.262,.046);
      vec3 axis=tip.xyz-middle;
      vec3 offset=alignBone(rest-bind,end-bind,axis);
      if(tip.w<.5)offset=mix(offset,alignBone(rest-bind,bind-origin,middle-(armPart?b:a)),smoothstep(bind.y-.052,bind.y+.052,rest.y));
      if(tip.w>.5)offset.xz=turn(min(1.5,age)*9.)*offset.xz;
      fallen=middle+offset;
    }
    fallen.y=max(.009,fallen.y);
    vec4 rotation=texelFetch(incidents,ivec2(27,gl_InstanceID),0);
    vec3 translation=texelFetch(incidents,ivec2(28,gl_InstanceID),0).xyz;
    v+=2.*cross(rotation.xyz,cross(rotation.xyz,v)+rotation.w*v)+translation;
    v=mix(v,fallen,smoothstep(0.,.13,age));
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
        scars +
        "varying vec3 surfacePoint;varying float tint; varying float damage;\n" +
        shader.fragmentShader
          .replace(
            "#include <map_fragment>",
            `
   #include <map_fragment>
   vec3 base=diffuseColor.rgb;
   float lum=dot(base,vec3(.299,.587,.114));
   vec3 team=${s ? "vec3(1.,.039,.019)" : "vec3(.021,.205,1.)"};
   float sat=max(max(base.r,base.g),base.b)-min(min(base.r,base.g),base.b);
   float mask=${k === 13 ? "smoothstep(.023,.11,base.r-base.g)*.91" : [0, 1, 3, 15, 16].includes(k) ? "smoothstep(.17,.42,sat)" : k === 2 ? "smoothstep(.0,.045,base.g-base.r)" : "0."};
   diffuseColor.rgb=mix(base,team*(lum*1.89+.052),clamp(mask+tint,0.,1.));
   vec3 cell=fract(floor(surfacePoint*251.)*.1031);
   cell+=dot(cell,cell.yzx+33.33);
   float grain=fract((cell.x+cell.y)*cell.z);
   float micro=1.-smoothstep(.002,.011,length(fwidth(surfacePoint)));
   float nap=sin(surfacePoint.y*1460.)*sin((surfacePoint.x+surfacePoint.z)*827.);
   diffuseColor.rgb*=1.+micro*(.19*(grain-.5)+.083*nap);
   float dust=(1.-smoothstep(.01,.33,surfacePoint.y))*(.055+.104*grain);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.22,.149,.093),dust);
   vec4 wounds=evidence(surfacePoint*(2./${h}));
   diffuseColor.rgb*=1.-.48*damage;
   diffuseColor.rgb*=1.-wounds.x*.61-wounds.z*.36;
   diffuseColor.rgb=mix(diffuseColor.rgb,${[5, 11, 16].includes(k) ? "vec3(.24,.21,.16)" : "vec3(.128,.001,.002)"},wounds.y);
   diffuseColor.rgb*=1.-wounds.w*.72;

   `,
          )
          .replace(
            "#include <roughnessmap_fragment>",
            `
          #include <roughnessmap_fragment>
          roughnessFactor=clamp(roughnessFactor*(.88+.15*damage)+micro*(grain-.5)*.132,.21,1.);
        `,
          )
          .replace(
            "#include <normal_fragment_maps>",
            `
          #include <normal_fragment_maps>
          vec3 face=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
          normal=normalize(mix(normal,face,.23));
        `,
          );
    }
  };
}
