import * as T from "three";
// Section IDs follow the bind pose in champions.ts. Apply the same joint
// chain to normals and to the depth pass to keep shadows on moving limbs.
export function championRig(mat: T.Material, poses: T.DataTexture) {
  const depth = mat instanceof T.MeshDepthMaterial;
  mat.customProgramCacheKey = () => "champion-1";
  mat.onBeforeCompile = (s) => {
    s.uniforms.falls = { value: poses };
    s.vertexShader =
      `
   attribute vec4 movement,action,gesture,grip;
   attribute vec2 section;
   uniform highp sampler2D falls;
   varying vec2 patina;
   varying vec3 fiber;
   mat2 spin(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
   vec4 joint(int i){return texelFetch(falls,ivec2(i,gl_InstanceID),0);}
   vec3 orient(vec3 p,vec3 a,vec3 b){
    a=normalize(a);b=normalize(b);vec3 axis=cross(a,b);
    return p+cross(axis,p)+cross(axis,cross(axis,p))/max(.001,1.+dot(a,b));
   }
   vec3 animateVertex(vec3 p,float loc){
    int part=int(section.x),actor=int(grip.x);
    float h=grip.y,b=grip.z,air=grip.w;
    float walk=movement.x,run=movement.y,attack=movement.z,idle=movement.w;
    float wind=gesture.x,follow=gesture.y,side=gesture.z;
    float hand=mod(section.x,2.)==0.?-1.:1.;
    float fall=action.w,age=action.x;
    bool ranged=actor==28||actor==29||actor==33||actor==35;
    float flight=air*run;
    float stepCycle=sin(walk)*run*(1.-air);
    bool diver=actor==17||actor==21||actor==27;
    bool grappler=actor==34||actor==36;
    float sweep=wind-attack*.55-follow*.4;
    float twist=side*(ranged?.16:actor==23||actor==32?.88:actor==30?.7:.42)*sweep+stepCycle*.11;
    if(actor==24)twist+=side*.42*follow;
    if(part==10){
      float f=clamp((1.591-position.y)*.79,0.,1.);
      p.z-=loc*f*(.08+run*.36+.24*air+.161*sin(position.x*9.+walk+idle*1.4));
      p.y+=loc*f*f*(run*.48+.33*air+.16*attack);
      p.x+=loc*f*(idle*.16+twist*.39);
    }
    if(part==11){
      vec3 root=vec3(0.,1.94,-.14)*loc;
      p-=root;
      float lash=1.29*attack+follow*.39;
      p.yz=spin(-.35-.18*idle+.79*wind-lash)*p.yz;
      p.xz=spin(side*(1.57*wind-.83*follow)+.26*idle)*p.xz;
      p+=root;
    }
    if(part>=2&&part<=5){
      float strong=actor==19?(hand<0.?1.:0.):actor==28||actor==22||actor==33||actor==30||actor==29||grappler?1.:actor==35?(hand<0.?1.:0.):step(0.,side*hand);
      float arm=attack*strong,cock=wind*strong;
      float shoulder=.17*hand*stepCycle-.19-.37*air;
      float bend=-.49-.24*air+.11*stepCycle;
      float fan=.133+.048*idle;
      if(ranged){
       shoulder+=-.89*arm-.43*cock;
       bend+=.23*arm-.72*cock;
       fan+=.35*cock;
      }else{
       shoulder+=.53*cock-1.22*arm+.51*follow*strong-.54*attack*(1.-strong);
       bend+=.42*arm-.89*cock-.63*attack*(1.-strong);
       fan+=.56*cock+.22*follow;
       if(actor==22||actor==19||actor==30){
         shoulder-=2.24*cock-.22*arm;
         bend+=.53*cock;
       }
      }
      // Blend out the flying silhouette as the attack connects.
      float cruise=flight*(1.-max(wind,attack));
      if(diver){
        shoulder+=cruise*(hand<0.?-2.26:1.36);
        bend+=cruise*(hand<0.?.6:-.33);
      }else if(!ranged){
        fan+=cruise*.49;
        shoulder+=cruise*1.25;
      }
      if(actor==28)fan+=.96*wind-.11*arm;
      if(actor==35){bend-=1.36*arm;shoulder+=.72*arm;}
      if(actor==23)fan+=.74*arm;
      if(actor==30)fan+=.87*wind-.16*arm;
      if(actor==18||actor==31){bend-=.56*arm;shoulder+=.18*arm-.34*follow;}
      if(actor==32||actor==21){fan+=.88*follow;shoulder-=.19*arm;}
      if(actor==20||actor==26)shoulder-=.27*cock;
      if(grappler){fan+=wind*.61-.16*arm;bend+=.12*arm;}
      vec3 origin=loc*vec3(.304*b*hand,1.51,0.);
      p-=origin;
      if(part>=4){
       p.y+=.32*loc;
       p.yz=spin(bend)*p.yz;
       p.y-=.32*loc;
      }
      p.xy=spin(hand*fan)*p.xy;
      p.yz=spin(shoulder)*p.yz;
      p.xz=spin(hand*(arm*.43+cock*.18))*p.xz;
      p+=origin;
    }
    if(part>=6&&part<=9){
     p.y-=loc*.943;
     if(part>=8){
      p.y+=.428*loc;
      p.yz=spin(.067+.82*max(0.,hand*cos(walk))*run+.57*air+.28*wind)*p.yz;
      p.y-=.428*loc;
     }
     float stepAngle=mix(.59*hand*stepCycle-.052,.22+hand*.4,air);
     if(actor==32||actor==21||actor==24)stepAngle-=(hand*side>0.?1.15:-.38)*attack;
     if(actor==22||actor==30)stepAngle+=hand*.51*wind;
     p.yz=spin(stepAngle+hand*.065*(1.-run)+.19*side*hand*attack-.18*wind)*p.yz;
     p.x+=loc*hand*.057;
     p.y+=loc*.943;
    }else{
      if(part==1||part==11)p.y-=.055*loc;
      if(part==1){
        p.xz=spin(-.64*twist)*p.xz;
        p.y-=loc*1.69;
        p.yz=spin(-flight*(diver?.75:.31))*p.yz;
        p.y+=loc*1.69;
      }
      p.xz=spin(twist)*p.xz;
      p.y-=loc*1.;
      p.yz=spin(.034*idle+.124*attack-.096*wind-.136*max(0.,-gesture.w))*p.yz;
      p.y+=loc*(1.+.009*idle);
    }
    if(age>0.&&action.y<0.){
      vec3 hip=joint(0).xyz,chest=joint(1).xyz;
      vec3 rest=position*.5;
      vec3 fallen=hip+orient(rest-vec3(0.,.462,0.),vec3(0.,1.,0.),chest-hip);
      if(part==1||part==11)fallen=joint(2).xyz+orient(rest-vec3(0.,.93,0.),vec3(0.,1.,0.),joint(2).xyz-chest);
      if(part>=2&&part<=9){
       bool arm=part<=5;
       vec4 tip=joint((arm?3:5)+(hand>0.?1:0));
       vec3 end=arm?vec3(hand*.152*b,.43,.0):vec3(hand*.055*b,.055,.0);
       fallen=tip.xyz+orient(rest-end,vec3(0.,-1.,0.),tip.xyz-(arm?chest:hip));
      }
      fallen.y=clamp(fallen.y,.012,1.75);
      if(part==10||part==11)fallen.y=mix(fallen.y,.014,smoothstep(.05,.59,age));
      p=mix(p,fallen*2.,loc*smoothstep(0.,.13,age));
    }
    return p*mix(1.,h*.5,loc);
   }
  ` +
      s.vertexShader
        .replace(
          "#include <beginnormal_vertex>",
          "vec3 objectNormal=animateVertex(normal,0.);",
        )
        .replace(
          "#include <begin_vertex>",
          `
    patina=vec2(section.y,action.w);
    fiber=position;
    vec3 transformed=animateVertex(position,1.);
  `,
        );
    if (!depth) {
      s.fragmentShader =
        "varying vec2 patina; varying vec3 fiber;\n" + s.fragmentShader;
      s.fragmentShader = s.fragmentShader
        .replace(
          "#include <roughnessmap_fragment>",
          `
     float metal=step(.5,patina.x)*(1.-step(1.5,patina.x));
     float roughnessFactor=mix(.66,.29,metal);
     vec3 cell=fract(floor(fiber*323.)*.103);
     float grain=fract(dot(cell,cell.zxy+19.1));
     float fine=1.-smoothstep(.001,.012,length(fwidth(fiber)));
     diffuseColor.rgb*=1.+(grain-.5)*.25*fine;
     diffuseColor.rgb*=(1.-.43*patina.y)*.81;
     totalEmissiveRadiance+=diffuseColor.rgb*(.018+step(1.5,patina.x)*1.87);
   `,
        )
        .replace(
          "#include <metalnessmap_fragment>",
          "float metalnessFactor=mix(.062,.67,metal);",
        );
    }
  };
}
