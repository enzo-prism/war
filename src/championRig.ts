import { scars } from "./scars";
import { complexion } from "./portrait";
import * as T from "three";
// Section IDs follow the bind pose in champions.ts. Apply the same joint
// chain to normals and to the depth pass to keep shadows on moving limbs.
export function championRig(
  mat: T.Material,
  poses: T.DataTexture,
  clock: { value: number },
  incidents: T.DataTexture,
) {
  const depth = mat instanceof T.MeshDepthMaterial;
  mat.customProgramCacheKey = () => "champion-1";
  mat.onBeforeCompile = (s) => {
    s.uniforms.incidents = { value: incidents };
    s.uniforms.clock = clock;
    s.uniforms.complexion = { value: complexion };
    s.uniforms.falls = { value: poses };
    s.vertexShader =
      `
   attribute vec4 movement,action,gesture,grip,paired,drape,detail;uniform float clock;
   varying vec2 skinUV;
   uniform highp sampler2D incidents;
   varying float woundRow; varying vec3 gene;
   attribute vec2 section;
   uniform highp sampler2D falls;
   varying vec4 patina;
   varying vec3 fiber;varying float sectionId;
   mat2 spin(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
   vec4 joint(int i){return texelFetch(falls,ivec2(i,int(-action.y-1.)),0);}
   vec3 orient(vec3 p,vec3 a,vec3 b){
    a=normalize(a);b=normalize(b);vec3 axis=cross(a,b);
    return p+cross(axis,p)+cross(axis,cross(axis,p))/max(.001,1.+dot(a,b));
   }
   vec3 animateVertex(vec3 p,float loc){
    int part=int(section.x),actor=int(grip.x);
    float h=grip.y,b=grip.z,air=grip.w;
    float walk=movement.x,run=movement.y,attack=movement.z,idle=movement.w;
    float wind=gesture.x,follow=gesture.y,side=sign(gesture.z),combo=abs(gesture.z)-1.;
    float hand=mod(section.x,2.)==0.?-1.:1.;
    float fall=action.w,age=action.x;
    float alt=clamp(-age,0.,1.);

    vec4 dna=actor>=89?texelFetch(incidents,ivec2(12,int(abs(action.y)-1.)),0):vec4(0.);
    bool humanForm=part>=40;
    if(actor>=90){
     if(humanForm){
      if(dna.x>=.5)return loc==0.?p:vec3(0.);
      part-=40; h=1.65; b=.83;
     }else if(dna.x<.5)return loc==0.?p:vec3(0.);
    }
    if(!humanForm&&(actor==91||actor==111||actor==159||actor==203)){
      float pace=walk+step(26.,section.x)*2.6;
      float bound=(.087*abs(sin(pace))*run+.054*idle-.185*wind+.116*attack)*loc;
      if(part>=24&&part<=27){
        vec2 pivot=loc*(part<=25?vec2(1.31,.44):vec2(1.07,-.61));
        p.yz=spin(hand*sin(pace)*.57*run-(part<=25?.7*attack:.0))*(p.yz-pivot)+pivot;
        p.y+=loc*(max(.0,hand*cos(pace))*.22*run*(1.-smoothstep(.11,.73,position.y)));
      }else{
        p.y+=bound;
        if(part==37){
         vec2 pivot=loc*vec2(1.03,.86);
         p.yz=spin(.09+.48*wind+.54*follow+.038*idle)*(p.yz-pivot)+pivot;
        }
        if(part==29||part==37){p.z+=loc*(.41*attack-.17*wind);p.y-=.1*attack*loc;}
        if(part==32)p.x+=loc*sin(clock*5.+position.z)*.34;
      }
      p.yz=spin(-.12*attack+.07*wind)*p.yz;
      if(action.y<0.){vec3 hip=joint(0).xyz;vec3 spine=joint(1).xyz-hip;
       p=mix(p,2.*hip*loc+orient(p-vec3(0.,1.,0.)*loc,vec3(0.,0.,1.),spine),smoothstep(0.,.21,age));}
      return p*mix(1.,.5*h,loc);
    }
    bool innerArm=part>=14&&part<=17;
    bool extra=part>=30&&part<=36;
    if(extra){
     float beat=clock*(4.9+mod(dna.w,4.));
     float lift=1.-action.w;
     if(part<=31){
       float spread=hand*(.41+.54*sin(beat)*lift+.73*wind-.42*attack);
       p.y-=1.47*loc;
       p.xy=spin(spread)*p.xy;
       p.y+=1.47*loc;
     }else if(part==32){
       float bend=min(1.,abs(position.z))*(.37*sin(beat*.77+position.z*2.)+.83*attack-.44*wind);
       p.xz=spin(bend*lift)*p.xz;
     }else if(part==33){
       p.x+=loc*.055*sin(beat*2.+position.x*7.);
       p.y+=loc*(.081*sin(beat*3.1+position.x*36.)+.14*attack);
     }else if(part==34){p.y-=1.34*loc;p.xy=spin(1.7*clock)*p.xy;p.y+=1.34*loc;}
     else{p.y-=1.21*loc;p.yz=spin(hand*(.36*sin(walk)*run+.22*sin(beat))-.7*attack)*p.yz;p.y+=1.21*loc;}
     part=0;
    }
    if(innerArm)part-=12;
    if(part>=20){
     if(part>=26){
       float axle=actor==57?(part==26?.477:part==27?-.433:-.768):(part==26?.564:-.559);
       vec2 pivot=vec2(.16,axle)*loc;
       p.yz=spin(-walk*.63)*(p.yz-pivot)+pivot;
     }else if(actor==60){
       if(part==21)p.xz=spin(.32*sin(walk*1.04)+.57*wind-.83*follow)*p.xz;
       if(part==22||part==23){
         p.y-=loc*.723;
         p.yz=spin(hand*sin(walk*.35)*run*.57)*p.yz;
         p.y+=loc*.723;
       }
       if(part==25){
          vec2 jaw=vec2(1.09,.578)*loc;
          p.yz=spin(.22+.39*wind-.35*attack)*(p.yz-jaw)+jaw;
       }
       if(part>=24){
          vec2 neck=vec2(.937,.28)*loc;
          p.yz=spin(.43*attack-.42*wind+.051*idle)*(p.yz-neck)+neck;
       }
     }
     float deploy=smoothstep(.16,.89,alt);
     vec3 pivot=vec3(0.,.56,0.)*loc;
     p.yz=spin((1.-deploy)*(actor==60?-.66:1.2))*p.yz;
     p=mix(pivot,p,1.-loc*(1.-deploy));
     return p*mix(1.,h*.5,loc);
    }
    bool robot=actor>=57&&actor<=66;
    bool ranged=actor==80||actor==82||actor==28||actor==29||actor==33||actor==35||actor==38||actor==39||actor==40||actor==42||actor==45||actor==47||actor==48||(actor>=52&&actor<=56)||(robot&&actor!=60&&actor!=57)||actor==68||actor==71||actor==73||actor==75;
    bool bow=actor==53||actor==75;
    bool spell=actor==39||actor==40||actor==45||actor==54||actor==71||actor==73;
    bool beast=actor==44||actor==50||actor==60;
    bool dash=actor==70||actor==51||actor==43||actor==56;
    float hurt=action.z;
    vec4 trauma=texelFetch(incidents,ivec2(8,int(abs(action.y)-1.)),0);
    int row=int(abs(action.y)-1.);
    vec4 lead=texelFetch(incidents,ivec2(9,row),0);
    vec4 rear=texelFetch(incidents,ivec2(10,row),0);
    vec4 core=texelFetch(incidents,ivec2(11,row),0);
    float blend=rear.w;
    vec4 balance=texelFetch(incidents,ivec2(25,row),0);
    vec4 pace=texelFetch(incidents,ivec2(26,row),0);
    vec4 expression=texelFetch(incidents,ivec2(17,row),0);
    vec4 clavicle=texelFetch(incidents,ivec2(22,row),0);
    vec4 mode=(actor>=77&&actor<89)||actor==37?texelFetch(incidents,ivec2(12,row),0):vec4(0.);
    bool failed=actor==83&&innerArm&&hand>0.&&hurt>.62;
    if(part==18){
      float skirt=1.-smoothstep(.22,1.04,position.y);
      p.z+=loc*skirt*(.066*sin(walk*1.6+position.x*7.)*run-.19*run-.13*attack);
      p.x+=loc*skirt*(.027*sin(3.7*clock+position.z*6.)+.107*side*follow);
    }
    if(actor==37&&detail.x==15.){
      vec3 root=loc*vec3(.304*b*hand,.829,.032);
      p=mix(p,root,loc*mode.x*(hand==mode.y?.66:1.));
    }
    if(actor==87&&detail.x==14.)p*=1.-loc*step(.49,mode.y);
    if(actor==82&&detail.x==13.){
      vec2 sight=vec2(1.867,0.)*loc;
      p.yz=spin(1.39*clamp(wind+attack+.26*follow,0.,1.))*(p.yz-sight)+sight;
    }
    // Curves take precedence over the standalone attack animation.
    // Keep an airborne knee from cancelling the authored kick.
    wind*=1.-blend;attack*=1.-blend;follow*=1.-blend;
    float breath=sin(clock*(3.+2.*hurt)+action.y*1.37);
    if(part==0){
      float ribs=smoothstep(1.08,1.41,position.y)*(1.-smoothstep(1.5,1.64,position.y));
      p.z+=loc*ribs*breath*(.005+.012*hurt);
      p.x*=1.+loc*ribs*breath*.011;
    }
    if(part==1){
      float blink=max(.56*trauma.x,max(action.w,1.-14.*abs(mod(clock+abs(action.y)*.76+grip.x*.21,3.46)-1.7)));
      float strain=clamp(blend*(.34*abs(rear.z)+.48*abs(core.x))+.76*attack+.58*max(0.,-gesture.w)+.18*wind+.27*hurt,0.,1.);
      if(section.y==5.&&detail.z>1.){
        float focus=sin(clock*1.3+action.y)+.19*sin(clock*9.1);
        p.x+=loc*.00154*focus;
        p.y+=loc*(.00053*cos(clock*2.4)+.0012*wind);
        p.z-=loc*.009*blink;
      }else{
        p.y+=loc*(detail.z*max(blink,.56*strain)+detail.w*strain);
        p.z+=loc*(detail.w*.55*strain-detail.z*.13*blink);
      }
      if(section.y==3.){
        // Cheek compression and brow tension are spatially separated.
        float cheek=exp(-dot((position.yz-vec2(1.83,.104))*vec2(46.,34.),(position.yz-vec2(1.83,.104))*vec2(46.,34.)));
        float brow=1.-smoothstep(.003,.026,abs(position.y-1.886));
        float front=smoothstep(.045,.111,position.z);
        p.y+=loc*front*strain*(.0043*cheek-.006*brow);
        p.x+=loc*cheek*strain*position.x*.046;
      }
      float jaw=1.-smoothstep(1.73,1.83,position.y);
      if(section.y==4.){
        p.y-=loc*strain*jaw*.011;
        float end=smoothstep(.12,1.,detail.y)*smoothstep(.01,.29,1.86-position.y)*(1.-smoothstep(.051,.103,position.z));
        float flutter=sin(6.8*clock+detail.x*1.3+position.y*27.);
        vec2 flow=mix(drape.xy,drape.zw,end);
        p.x+=loc*end*(.18*flow.x+.021*flutter+.027*idle);
        p.z-=loc*end*(.24*flow.y+.019*flutter+.041*attack);
        p.y+=loc*end*(.092*flow.y+.012*flutter);
      }
    }
    float upper=combo==2.?attack:0.,hook=combo==1.?attack:0.,drive=combo==4.?attack:0.;
    float flight=air*run;
    float stepCycle=sin(walk)*run*(1.-air);
    bool diver=actor==17||actor==21||actor==27||actor==41||actor==67||actor==76;
    bool grappler=actor==34||actor==36;
    float sweep=wind-attack*.55-follow*.4;
    float twist=side*(ranged?.16:actor==23||actor==32?.88:actor==30?.7:.42)*sweep+stepCycle*.11;
    if(actor==24)twist+=side*.42*follow;
    if(!ranged)twist+=side*(.55*hook-.31*drive-.21*upper);
    float grasp=paired.x, hoist=paired.y, thrown=paired.z, slip=paired.w;
    twist=mix(twist*(1.-grasp),rear.z,blend);
    if(part==12||part==13){
     vec3 hinge=vec3(.128*hand,1.51,-.17)*loc;
     p-=hinge;
     p.xz=spin(hand*(.42*idle-.57*wind-.92*attack))*p.xz;
     p.xy=spin(hand*(.25*wind-.32*follow))*p.xy;
     p+=hinge;
    }
    if(part==10){
      float f=clamp((1.591-position.y)*.79,0.,1.);
      vec2 gust=mix(drape.xy,drape.zw,smoothstep(.05,.99,f));
      float wave=sin(position.x*8.+walk*.52+idle*2.1-5.1*f+blend*2.7*rear.z);
      float bend=(.055+gust.y+.12*air+.10*wave+.076*attack)*smoothstep(.0,.77,f);
      vec2 pivot=vec2(1.59,-.14)*loc;
      p.yz=spin(bend)*(p.yz-pivot)+pivot;
      p.xy=spin(gust.x*f)*(p.xy-vec2(0.,pivot.x))+vec2(0.,pivot.x);
      p.x+=loc*f*(idle*.115+twist*.33);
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
      if(actor==49||actor==72||actor==63||actor==71)strong=hand<0.?1.:0.;
      if(actor==48||actor==66)strong=hand>0.?1.:0.;
      if(spell||beast||actor==47||actor==61||actor==37&&combo==4.)strong=1.;
      float arm=attack*strong,cock=wind*strong;
      float limp=trauma.z*(1.-attack)*(1.-grasp)*step(0.,hand);
      float shoulder=.37*hand*stepCycle-.19-.37*air+.24*limp;
      shoulder-=.041*breath*(1.-run);
      float bend=-.56-.24*air+.18*stepCycle-.44*limp;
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
      if(!ranged){
        shoulder-=strong*(.44*upper+.21*drive);
        bend-=strong*(.72*hook+.43*upper);
        fan+=strong*(.56*hook-.19*drive);
      }
      if(beast){shoulder-=1.94*cock;fan+=.48*wind;bend+=.34*cock;}
      if(actor==37||actor==51||actor==43){fan+=.73*wind-.24*attack;shoulder-=.3*attack+.28*follow;}
      if(actor==49||actor==72){shoulder-=2.67*cock;fan+=.3*wind;bend+=.63*cock;}
      if(actor==38&&hand<0.){shoulder=-.7-1.2*(wind+arm);bend=-.68-.61*arm;fan=-.33*arm;}
      if(spell){fan+=wind*.87+hand*attack*.2;shoulder-=wind*.75+arm*.23; bend-=.35*follow;}
      if(actor==47||robot&&ranged){shoulder-=.18*attack;fan-=.11*arm;}
      if(bow){
        float draw=wind+.73*attack;
        shoulder=mix(shoulder,hand>0.?-1.48:-.64,draw);
        bend=mix(bend,hand>0.?-.03:-1.73,draw);
        fan=mix(fan,hand>0.?-.19:.32,draw);
      }
      if(dash){shoulder+=.74*hand*stepCycle; bend-=.92*run;}
      if(actor==48&&hand>0.)shoulder-=.23+.13*idle;
      if(actor==69)fan+=.61*cock;
      if(actor==45)fan+=.31;
      // Change the attack silhouette through wind-up, contact and recovery.
      // A paired move can still take full control of both arms below.
      float envelope=clamp(wind+attack+.69*follow,0.,1.);
      if(actor==37||actor==51||actor==59){
        if(combo==4.||combo==0.){
          fan=mix(fan,-.62*wind+.17*attack+1.33*follow,envelope);
          shoulder=mix(shoulder,-1.67-.27*wind+.62*follow,envelope);
          bend=mix(bend,-.94*wind-.14*attack-.39*follow,envelope);
        }else{fan+=strong*(.81*wind-.54*attack);shoulder-=.55*arm;}
      }
      if(actor==28||actor==45||actor==54||actor==40){
        float palm=combo==1.||combo==3.?step(0.,hand*side):1.;
        shoulder=mix(shoulder,-1.33-.82*wind-.22*palm+.63*follow,envelope);
        bend=mix(bend,-.16-1.35*(1.-palm)-1.1*wind*palm,envelope);
        fan=mix(fan,1.33*wind-.19*attack+.33*follow,envelope);
      }
      if(actor==38&&hand<0.){
        shoulder=mix(shoulder,-.77,envelope);
        bend=mix(bend,-2.18,envelope);
        fan=mix(fan,-.52,envelope);
      }
      if(actor==56||actor==68||actor==43||actor==70){
        float leadHand=step(0.,side*hand);
        float angle=combo==2.||combo==3.?1.:0.;
        fan+=leadHand*(.91*wind-.37*attack+.39*follow)*angle;
        shoulder+=(1.-leadHand)*(.87*attack-.46*wind)-leadHand*angle*.34*arm;
        bend-=(1.-leadHand)*.88*wind;
      }
      if((actor==17||actor==27||actor==67||actor==76)&&combo==3.){
        shoulder=mix(shoulder,-2.65*wind-1.27*attack-.45*follow,envelope);
        fan=mix(fan,-.23,envelope);
        bend=mix(bend,-.7*wind-.27*attack-.58*follow,envelope);
      }
      if(robot&&ranged&&strong<.5){
        bend-=.95*wind;
        fan+=.51*attack;
        shoulder+=.53*follow;
      }
      if(actor>=77&&actor<89){
        bool primaryHand=hand<0.;
        float f=step(0.,side*hand);
        float strike=wind*.5-attack*1.06+follow*.58;
        float delay=1.-smoothstep(.02,.96,wind);
        shoulder=-.31+.12*stepCycle*hand+.037*breath;
        bend=-.61+.06*idle;
        fan=.22;
        if(actor==77){
          shoulder+=primaryHand?strike:-1.17*mode.w;
          bend+=primaryHand?-.76*wind+.46*attack:.48*mode.w;
          fan+=primaryHand?.67*wind-.33*attack:-.39*mode.w;
          if(hurt>.72){shoulder+=.28*hand;bend-=.22*breath;}
        }else if(actor==80||actor==82){
          float ready=clamp(wind+attack+follow+.39*air,0.,1.);
          if(primaryHand){shoulder-=.98*ready;bend+=.43*ready-.37*follow;fan-=.44*ready;}
          else{shoulder-=mode.w*1.04;bend+=.47*mode.w;fan+=.52*air-.61*mode.w;}
        }else if(actor==83){
          float spread=mode.y;
          shoulder+=strike*.65-spread*(innerArm?-.29:.93);
          fan+=spread*(innerArm?.37:1.04)-.39*attack;
          bend+=.39*spread;
          if(failed){shoulder=.33;fan=.07;bend=-.16;}
        }else if(actor==78||actor==86||actor==87){
          float beat=actor==87&&primaryHand?delay:1.;
          shoulder+=mix(-.58*wind+.31*follow,strike*beat,f)-.64*mode.w;
          bend+=mix(-.68*attack,.52*attack-.63*wind,f);
          fan+=(actor==86?.62:.11)+.63*wind-.6*attack+.54*follow;
        }else if(primaryHand){
          shoulder+=strike-(actor==81?.42:.11);
          fan+=.6*wind-.49*attack;
          bend+=.39*attack-.79*wind;
          if(actor==79||actor==88)fan-=.44;
        }else{
          shoulder-=actor==81?.65+.56*mode.w:.36*attack;
          fan+=.42*wind;
          bend-=.52*wind;
        }
        if(primaryHand&&mode.z>0.){shoulder=mix(shoulder,-1.05,mode.z);bend=mix(bend,-.44,mode.z);fan=mix(fan,-.37,mode.z);}
      }
      if(humanForm){
        float windup=smoothstep(0.,.21,clock);
        shoulder=hand>0.?-1.25:-.78-.68*windup;
        bend=hand>0.?-1.12:-1.29+.27*windup;
        fan=hand>0.?-.43:-.23-.28*windup;
      }
      if(gesture.w>0.){
        shoulder=mix(shoulder,-.85,gesture.w);
        bend=mix(bend,-1.89,gesture.w);
        fan=mix(fan,-.22,gesture.w);
      }
      shoulder=mix(shoulder,-1.43-hoist*1.23-.29*hand*attack,grasp);
      bend=mix(bend,-.37-.14*hand,grasp);
      fan=mix(fan,-.095,grasp);
      shoulder=mix(shoulder,.73*hand-1.54+.44*idle,thrown);
      bend=mix(bend,-.85-.46*hand,thrown);
      fan=mix(fan,1.15+.28*idle,thrown);
      shoulder=mix(shoulder,-.94+.56*hand,slip);
      bend=mix(bend,-1.89,slip);
      fan=mix(fan,-.4,slip);
      // High guard, open off-hand, air braking and a damaged guard.
      float ready=balance.x*(robot?.33:ranged?.6:1.);
      shoulder-=ready*(.79+.27*hand)+.28*pace.w;
      bend-=ready*(.91-.18*hand);
      fan+=abs(balance.z)*.31+balance.y*.43-.19*ready;
      shoulder+=balance.w*step(0.,hand)*.39-.29*pace.y;
      bend+=balance.w*step(0.,hand)*.21;
      // The same local arm curves drive the visible and shadow skin.
      vec3 pose=hand<0.?lead.xyz:vec3(lead.w,rear.xy);
      shoulder=mix(shoulder,pose.x,blend);
      bend=mix(bend,pose.y,blend);
      fan=mix(fan,pose.z,blend);
      if(innerArm&&actor>=89){
        float punch=smoothstep(.09,.87,attack+.67*follow);
        fan+=.46+.14*hand;shoulder+=.41-.94*punch;bend-=.55-.69*punch;
      }
      if(innerArm){
        fan-=.13*mode.y;shoulder+=mode.y*(.71+.24*hand);bend-=.53*mode.y;
      }
      if(actor==87&&hand>0.&&mode.y<1.){
        float reach=sin(mode.y*3.14159);
        shoulder=mix(shoulder,-2.91,reach);bend=mix(bend,-1.51,reach);fan=mix(fan,-.19,reach);
      }
      if(detail.x<0. && part>=4){
        vec3 hinge=detail.yzw*loc;
        p-=hinge;
        float flex=expression.x*(1.-.065*(-detail.x-1.));
        p.xy=spin(hand*flex*(.64+.92*(1.-smoothstep(.0,.046,detail.z-position.y))))*p.xy;
        p.yz=spin(.13*flex*(detail.x+2.5))*p.yz;
        p+=hinge;
      }
      vec3 origin=loc*vec3(.304*b*hand,1.51,0.);
      vec3 gripRest=p-vec3(.304*b*hand,.833,0.)*loc;
      if(actor>=77&&part>=4&&detail.x>=10.){
        vec3 gripPoint=loc*vec3(hand*.304*b,.833,0.);
        p-=gripPoint;
        if(detail.x==11.||detail.x==12.){
          float on=mode.x*(detail.x==12.||innerArm?mode.y:1.);
          float baseZ=loc*(actor==79?.255:.142)*(detail.x==12.?-1.:1.);
          p.z=baseZ+(p.z-baseZ)*mix(1.,on,loc);
          p.xy*=mix(1.,on,loc);
        }
        float cut=attack+.55*follow;
        float wrist=-.11+.84*cut-.28*wind+.21*idle;
        float sweepAngle=hand*(.41+.67*wind-.81*attack-.53*follow);
        if(actor==79||actor==88){
          wrist=.94+.96*wind-.69*attack+.8*follow;
          sweepAngle=-1.06+.54*wind+1.88*attack;
        }
        if(actor==83){
          wrist+=hand*(innerArm?-1.:1.)*mode.y*(mod(clock,6.2831853)*8.);
          sweepAngle=hand*.73;
        }
        if(actor==78&&hand>0.)wrist+=2.83*(1.-smoothstep(.25,.91,attack+blend));
        if(actor==80||actor==82){wrist=0.;sweepAngle=0.;}
        if(actor==87&&hand<0.)wrist+=.74*wind-.63*follow;
        if(blend>0.){wrist=mix(wrist,clamp(-shoulder-bend-.8,-.39,1.97)+(innerArm?.86:0.),blend);sweepAngle=mix(sweepAngle,hand*(innerArm?.72:-.39),blend);}
        p.yz=spin(wrist)*p.yz;
        p.xz=spin(sweepAngle)*p.xz;
        if(failed||(actor==87&&hand>0.&&mode.y<.49))p*=1.-loc;
        p+=gripPoint;
      }
      float bicep=(1.-smoothstep(.0,.112,abs(position.y-1.33)))*smoothstep(0.,.082,position.z);
      p.z+=loc*.017*bicep*smoothstep(.5,1.9,-bend);
      vec3 restArm=p-origin;
      p-=origin;
      if(part>=4){
       p.y+=.32*loc;
       p.yz=spin(bend)*p.yz;
       p.y-=.32*loc;
      }
      p.xy=spin(hand*fan)*p.xy;
      p.yz=spin(shoulder)*p.yz;
      p.xz=spin(hand*((arm*.43+cock*.18)*(1.-grasp)+.081*grasp))*p.xz;
      if(blend>0.&&!innerArm){
        vec4 elbow=texelFetch(incidents,ivec2(13,row),0);
        int slot=14;
        if(hand*elbow.w<=0.){
          elbow=texelFetch(incidents,ivec2(15,row),0);slot=16;
        }
        float influence=hand*elbow.w;
        if(influence>0.){
          vec3 down=vec3(0.,-1.,0.);
          vec3 lower=texelFetch(incidents,ivec2(slot,row),0).xyz;
          vec3 aimed=part<4?orient(restArm,down,elbow.xyz):
            elbow.xyz*loc+orient(restArm-.32*loc*down,down,lower);
          if(part>=4&&(actor>=77&&detail.x>=10.||actor==49||actor==72||actor==43)){
            vec4 line=texelFetch(incidents,ivec2(hand<0.?23:24,row),0);
            if(line.w>0.&&(detail.x>=10.||position.z>.11||position.z<-.11)){
              aimed=loc*(elbow.xyz+lower)+orient(gripRest,vec3(0.,0.,1.),line.xyz);
            }
          }
          p=mix(p,aimed,influence);
        }
      }
      p+=origin;
      p.z+=loc*clavicle.x;
      if(innerArm)p.y-=(actor>=89?.287:.14*mode.y)*loc;
    }
    if(part>=6&&part<=9){
     vec3 bindLeg=p;
     p.y-=loc*.943;
     float kick=blend*max(0.,core.y*hand);
     float snap=(actor==68||actor==56||actor==52||actor==43||actor==32)&&combo==3.&&side==hand?(1.-blend):0.;
     if(part>=8){
      p.y+=.428*loc;
      p.yz=spin(snap*(1.38*wind+.83*follow)+1.83*kick*(1.-core.z)+.067+.82*max(0.,hand*cos(walk))*run+.57*air*(1.-kick)+.28*wind+.83*thrown+.56*slip+.27*grasp)*p.yz;
      p.y-=.428*loc;
     }
     float stepAngle=mix((.61-.18*trauma.w*step(0.,hand))*hand*stepCycle-.052,.22+hand*.4,air*(1.-kick));
     if(actor==32||actor==21||actor==24)stepAngle-=(hand*side>0.?1.15:-.38)*attack;
     if(actor==22||actor==30||beast)stepAngle+=hand*.51*wind;
     if((dash||actor==44||actor==52)&&hand==side)stepAngle-=1.33*attack;
     if(actor==70)stepAngle+=.57*hand*stepCycle;
     stepAngle+=(-.63+.57*hand)*thrown+(.53*hand-.44)*slip+grasp*(hand*.46-.27);
     stepAngle+=pace.x*(.35+.44*hand)-.26*balance.y+pace.y*hand*.43*stepCycle;
     p.yz=spin(stepAngle-snap*(1.05*wind+1.8*attack+.63*follow)-kick*(1.93-.42*core.z)+hand*.065*(1.-run)+.19*side*hand*attack-.18*wind)*p.yz;
     p.x+=loc*hand*.057;
     p.y+=loc*.943;
     int leg=hand<0.?18:20;
     vec4 thigh=texelFetch(incidents,ivec2(leg,row),0);
     if(thigh.w>0.){
       vec4 calf=texelFetch(incidents,ivec2(leg+1,row),0);
       vec3 down=vec3(0.,-1.,0.);
       vec3 origin=vec3(.109*b*hand,.943,0.)*loc;
       vec3 rest=bindLeg-origin;
       vec3 planted=origin+orient(rest,down,thigh.xyz);
       if(part>=8){
         vec3 knee=origin+thigh.xyz*loc;
         planted=knee+orient(rest-.428*loc*down,down,calf.xyz);
         // Cancel shin pitch at the ankle while the boot carries weight.
         vec3 foot=rest-.867*loc*down;
         foot.xz=spin(.11*hand)*foot.xz;
         planted=mix(planted,knee+calf.xyz*loc+foot,(1.-calf.w)*(1.-smoothstep(.104,.194,position.y)));
       }
       p=mix(p,planted,thigh.w);
     }
    }else{
      if(part==1||part==11)p.y-=.014*loc;
      if(part==1){
        p.xz=spin(-.64*twist+blend*core.w+.055*sin(clock*1.34+action.y)+.21*side*max(0.,-gesture.w))*p.xz;
        p.y-=loc*1.69;
        p.xy=spin(.036*hurt+.18*gesture.w*side+expression.z)*p.xy;
        p.yz=spin(expression.y+.092*balance.w-.12*balance.y)*p.yz;
        p.yz=spin(-flight*(diver?.75:.31))*p.yz;
        p.y+=loc*1.69;
      }
      // The belt turns against the shoulder line. Attach the neck and
      // both upper arms to the chest, with compression through the ribs.
      float spine=part==0||part==18?smoothstep(.98,1.415,position.y):1.;
      p.xz=spin(mix(-.13*twist+clavicle.z,twist,spine))*p.xz;
      if(part==0){
        float pec=smoothstep(.02,.23,abs(position.x))*smoothstep(1.22,1.51,position.y);
        p.z+=loc*clavicle.x*pec;
        p.z-=loc*clavicle.w*.032*smoothstep(.04,.15,position.z)*smoothstep(1.,1.37,position.y);
      }
      p.y-=loc*1.;
      float lean=balance.y*.25+balance.w*.123+.07*balance.x-.105*pace.y+blend*core.x+(1.-expression.w)*(.122*hurt+.087*trauma.y+.021*breath+.16*drive+.12*wind*float(beast)+.034*idle+.124*attack-.096*wind-.136*max(0.,-gesture.w));
      p.yz=spin(lean*(.33+.67*spine))*p.yz;
      p.y+=loc*(1.+.009*idle);
    }

    if(actor>=89&&!humanForm&&action.y>0.){
      float load=movement.z+.44*gesture.y;
      if(dna.y==2.){
        float roll=smoothstep(.18,.75,run+.87*load)*(1.-blend*.74);
        p-=loc*vec3(0.,1.08,0.);
        p*=1.-loc*roll*(part>=2?.64:.12);
        p.yz=spin(roll*(walk*1.24+movement.z*6.28))*p.yz;
        p.y+=loc*mix(1.08,.69,roll);
      }
      if(dna.y==3.){
        p.y-=.95*loc;p.yz=spin((part<2?.51:.13)*(1.-.8*blend))*p.yz;p.y+=.95*loc;
      }
      if(dna.y==4.){p.x+=loc*.061*sin(clock*4.+position.y*5.);p.y*=1.+loc*.11*(load-gesture.x);}
      if(dna.y==5.){p.y-=loc*.92;p.yz=spin(.29*run*(1.-blend))*p.yz;p.y+=loc*.92;}
      if(dna.y==8.&&part>=2&&part<=5)p.z+=loc*load*.51*(1.-smoothstep(.92,1.49,position.y));
      if(dna.y==9.)p.y+=loc*.086*abs(sin(walk))*run;
      if(actor>89)p*=1.-loc*.33*dna.z;
    }
    if(age>=0.&&action.y<0.){
      vec3 hip=joint(0).xyz,chest=joint(1).xyz;
      vec3 rest=mix(normal,position*.5,loc);
      if(actor>=77&&detail.x>=10.&&detail.x<=12.)rest=mix(rest,vec3(hand*.152*b,.416,0.)*loc,loc*smoothstep(0.,.13,age));
      vec3 fallen=hip*loc+orient(rest-loc*vec3(0.,.462,0.),vec3(0.,1.,0.),chest-hip);
      if(part==1||part==11)fallen=loc*joint(2).xyz+orient(rest-loc*vec3(0.,.93,0.),vec3(0.,1.,0.),joint(2).xyz-chest);
      if(part>=2&&part<=9){
       bool arm=part<=5;
       vec4 tip=joint((arm?3:5)+(hand>0.?1:0));
       vec3 mid=joint((arm?7:9)+(hand>0.?1:0)).xyz;
       vec3 bind=arm?vec3(hand*.152*b,.595,0.):vec3(hand*.055*b,.258,0.);
       bool distal=arm?part>=4:part>=8;
       vec3 root=arm?chest:hip;
       vec3 direction=distal?tip.xyz-mid:mid-root;
       if(tip.w>.5)direction=tip.xyz-mid;
       fallen=loc*mid+orient(rest-loc*bind,vec3(0.,-1.,0.),direction);
      }
      if(loc>.5){
        fallen.y=max(fallen.y,.012);
        if(part==10||part==11)fallen.y=mix(fallen.y,.014,smoothstep(.05,.59,age));
        fallen*=2.;
      }
      vec4 rotation=texelFetch(incidents,ivec2(27,row),0);
      vec3 translation=texelFetch(incidents,ivec2(28,row),0).xyz;
      p+=2.*cross(rotation.xyz,cross(rotation.xyz,p)+rotation.w*p)+2.*loc*translation;
      p=mix(p,fallen,smoothstep(0.,.13,age));
    }
    if(alt>0.){
      float fold=smoothstep(.08,.85,alt);
      vec3 anchor=vec3(0.,.79,0.)*loc;
      p-=anchor;
      p.yz=spin(fold*(part<6?1.47:-1.4))*p.yz;
      p+=anchor;
      p=mix(p,vec3(0.,.48,0.)*loc,fold*loc);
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
    woundRow=abs(action.y)-1.;patina=vec4(section.y,action.z,grip.x,abs(action.y));
    fiber=position;sectionId=section.x;skinUV=detail.xy;
    gene=grip.x>=89.?texelFetch(incidents,ivec2(12,int(woundRow)),0).yzw:vec3(0.);
    vec3 transformed=animateVertex(position,1.);
  `,
        );
    // Stagger holes along the hem. Use the same cutout in the shadow pass.
    s.fragmentShader =
      "varying vec4 patina; varying vec3 fiber; varying float sectionId; varying vec3 gene;\n" +
      s.fragmentShader.replace(
        "#include <clipping_planes_fragment>",
        `
      #include <clipping_planes_fragment>
      if(sectionId==10.&&patina.y>.22){
        float edge=.19+.57*(patina.y-.22)*(.72+.61*sin(fiber.x*39.)+.22*sin(fiber.x*155.));
        float rip=sin(fiber.x*61.+sin(fiber.y*13.))*.053+sin(fiber.y*101.)*.01;
        if(fiber.y<edge+rip||length(fiber.xy-vec2(.28,.72))<.155*(patina.y-.36)+rip*.65)discard;
      }
    `,
      );
    if (!depth) {
      s.fragmentShader =
        scars +
        "uniform sampler2D complexion;varying vec2 skinUV;\n" +
        s.fragmentShader;
      s.fragmentShader = s.fragmentShader
        .replace(
          "#include <roughnessmap_fragment>",
          `
     float metal=step(.5,patina.x)*(1.-step(1.5,patina.x));
     float skin=step(abs(patina.x-3.),.25),hair=step(abs(patina.x-4.),.25),eye=step(abs(patina.x-5.),.25);
     float cloth=1.-step(.5,patina.x);
     if(skin>.5){
       vec3 tex=texture2D(complexion,skinUV).rgb;
       diffuseColor.rgb*=tex*vec3(1.21,1.26,1.37);
     }
     skin+=step(5.5,patina.x);
     float strand=sin(149.*skinUV.x+.7*sin(skinUV.y*9.))*sin(235.*skinUV.x+5.*skinUV.y);
     if(hair>.5)diffuseColor.rgb*=.85+.46*strand;

     float roughnessFactor=mix(.58,.265,metal);
     float fresnel=1.-clamp(abs(dot(normalize(vNormal),normalize(vViewPosition))),0.,1.);
     float silk=pow(fresnel,3.);
     if(eye>.5&&length(skinUV)>.0001){
       vec2 iris=skinUV-.064*normalize(vViewPosition).xy;
       float a=atan(iris.y,iris.x),r=length(iris);
       diffuseColor.rgb*=.89+.33*sin(37.*a+2.*sin(a*11.)+r*6.);
       diffuseColor.rgb*=.22+.84*smoothstep(.35,.49,r)*(1.-smoothstep(.74,.98,r));
       float glint=1.-smoothstep(.02,.195,length(iris-vec2(-.24,.36)));
       totalEmissiveRadiance+=vec3(3.4,3.57,3.91)*glint+.13*silk;
     }
     vec3 cell=fract(floor(fiber*323.)*.103);
     cell+=dot(cell,cell.zxy+19.1);float grain=fract((cell.x+cell.y)*cell.z);
     float fine=1.-smoothstep(.001,.012,length(fwidth(fiber)));
     diffuseColor.rgb*=1.+(grain-.5)*.25*fine;
     float wear=clamp(patina.y,0.,1.);
     vec3 q=fiber+vec3(.172,.264,.331)*(patina.z+patina.w);
     vec2 uv=vec2(q.x+.69*q.z,q.y-.52*q.z);
     vec2 warp=vec2(fiber.x+.45*fiber.z,fiber.y+.26*fiber.z);
     float weave=sin((warp.x+warp.y)*396.)*sin((warp.y-warp.x)*381.);
     float rib=sin(uv.y*170.+2.*sin(uv.x*53.)+sin(uv.x*25.));
     float fold=pow(.5+.5*rib,3.)*smoothstep(.72,.99,abs(sin(fiber.y*9.+.24*sin(fiber.x*19.))));
     float fuzz=sin(uv.x*66.)*sin(uv.y*31.)*sin(fiber.z*49.);
     float seam=1.-smoothstep(.0,.007,abs(abs(fiber.x)-(.126+.022*sin(fiber.y*12.))));
     seam*=smoothstep(1.02,1.19,fiber.y)*(1.-smoothstep(1.5,1.6,fiber.y));
     // Rolled sleeve hems and stitching follow the undeformed surface.
     float sleeve=step(1.5,sectionId)*(1.-step(5.5,sectionId));
     float stitchDistance=abs(fiber.y-(1.216+.026*sin(fiber.x*19.+fiber.z*12.)));
     float thread=smoothstep(.15,.59,sin((fiber.x+fiber.z)*532.))*fine;
     float hem=(1.-smoothstep(.002,.009,stitchDistance))*sleeve;
     float piping=smoothstep(.002,.004,stitchDistance)*(1.-smoothstep(.005,.009,stitchDistance))*sleeve;
     diffuseColor.rgb*=1.+cloth*(-.44*hem+.58*piping*(.38+.62*thread));
     float residue=1.-smoothstep(.045,.54,fiber.y+.054*fuzz);
     diffuseColor.rgb*=.86+cloth*(.094*weave*fine-.115*fold-.23*seam)+.047*fuzz;
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.15,.087,.057),residue*(.22+.14*grain));
     roughnessFactor+=.08*fuzz+.092*residue+.036*weave*fine*cloth;
     float pore=sin(fiber.y*1831.+sin(fiber.x*543.)+sin(fiber.z*933.))*sin(fiber.x*1622.+.9*sin(733.*fiber.z));
     float bloodFlow=smoothstep(.049,.105,fiber.z)*(1.-smoothstep(.016,.071,abs(fiber.y-1.817)));
     float wrinkles=sin(fiber.y*708.+sin(fiber.x*73.)+sin(fiber.x*114.))*(1.-smoothstep(.012,.035,abs(fiber.y-1.91)));
     diffuseColor.rgb*=mix(vec3(1.),vec3(1.075,.87,.811),bloodFlow*skin);
     float enamel=metal*.54+cloth*.18;
     diffuseColor.rgb+=enamel*silk*vec3(.18,.21,.25);
     roughnessFactor=mix(roughnessFactor,.47+.048*grain-.071*bloodFlow,skin);
     roughnessFactor=mix(roughnessFactor,.41+.088*strand,hair);
     roughnessFactor=mix(roughnessFactor,.19,eye);
     if(patina.z>=89.){
       vec3 cellPos=fiber*vec3(13.,19.,14.);
       float vein=abs(sin(cellPos.x+sin(cellPos.y))+sin(cellPos.y+cos(cellPos.z)));
       vec2 code=floor(gene.xz+.5);
       if(code.y==90.||code.y==189.||code.y==207.){
        float hot=1.-smoothstep(.021,.17,vein);
        diffuseColor.rgb*=.48+.39*grain;
        totalEmissiveRadiance+=vec3(3.5,.65,.027)*hot;
       }else if(code.x==6.){roughnessFactor=.17+.22*grain;diffuseColor.rgb*=.69+.32*step(.19,vein)+silk*.56;}
       else if(code.x==4.){roughnessFactor=.19;totalEmissiveRadiance+=diffuseColor.rgb*silk*.62;}
       else if(code.x==7.){totalEmissiveRadiance+=vec3(.51,.73,.91)*step(.998,grain)*fine+vec3(.16,.34,.44)*silk;}
       else if(code.x==3.)diffuseColor.rgb*=.89+.16*sin(uv.x*371.+sin(uv.y*88.))*fine;
       totalEmissiveRadiance+=vec3(.69,3.8,.31)*gene.y*gene.y;
     }
     vec4 trauma=evidence(fiber);
     float breach=trauma.w;
     if(wear>.01||dot(trauma,vec4(1.))>.0){
       bool plated=(patina.z>=57.&&patina.z<=66.)||patina.z==29.||patina.z==47.||patina.z==33.||patina.z==55.||metal>.5;
       if(plated){
         diffuseColor.rgb*=1.-.79*trauma.x;
         diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.29,.27,.23),trauma.y);
         diffuseColor.rgb*=1.-.91*breach;
         totalEmissiveRadiance+=vec3(3.1,.31,.027)*breach*wear;
       }else{
         diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.55,.11,.24),min(1.,trauma.x*1.36));
         diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.182,.003,.004),trauma.y);
         diffuseColor.rgb*=1.-.52*breach;
         roughnessFactor-=.27*trauma.y;
       }
       diffuseColor.rgb*=1.-.91*trauma.z;
       roughnessFactor+=.16*trauma.z;
       float stria=sin(uv.x*35.+uv.y*78.+sin(uv.y*26.)+.6*sin(uv.x*19.));
       float scuff=.31*sin(uv.y*29.+q.x*14.)+.31*cos(uv.x*27.-uv.y*13.)+.28*sin(q.z*43.+q.y*34.)+.21*grain;
       float scars=smoothstep(.91,.99,stria)*smoothstep(.47,.9,scuff+.48*wear);
       float soot=smoothstep(.48,1.19,scuff+.59*wear);
       float splash=smoothstep(.78,1.08,scuff+.46*wear+.07*stria);
       bool mechanical=(patina.z>=57.&&patina.z<=66.)||patina.z==29.||patina.z==47.||patina.z==33.||patina.z==55.;
       vec3 stain=mechanical?vec3(.018,.016,.01):vec3(.19,.002,.001);
       diffuseColor.rgb*=1.-.54*soot;
       diffuseColor.rgb=mix(diffuseColor.rgb,stain,splash*.43);
       diffuseColor.rgb=mix(diffuseColor.rgb,metal>.5?vec3(.6,.55,.46):stain,scars*min(1.,wear*3.));
       roughnessFactor=clamp(roughnessFactor+soot*.19-splash*.39,.16,.93);
       if(mechanical)totalEmissiveRadiance+=vec3(1.8,.12,.01)*scars*smoothstep(.65,1.,wear);
     }
     if(patina.z>=77.&&(skinUV.x==11.||skinUV.x==12.)){
       float edge=abs(dot(normalize(vNormal),normalize(vViewPosition)));
       totalEmissiveRadiance+=vColor.rgb*4.6+vec3(.77)*smoothstep(.82,1.,edge);
     }
     if(patina.z==77.&&patina.x==2.&&wear>.72)diffuseColor.rgb*=.22+.78*step(.12,sin(239.*wear+53.*fiber.x));
     totalEmissiveRadiance+=diffuseColor.rgb*(.018+step(abs(patina.x-2.),.25)*1.87);
   `,
        )
        .replace(
          "#include <metalnessmap_fragment>",
          "float metalnessFactor=mix(.039,.78,metal);",
        )
        .replace(
          "#include <normal_fragment_maps>",
          `
          #include <normal_fragment_maps>
          // Surface gradient in view space, derived from the bind pose
          // so weave, scuffs and folds follow articulation without UV swim.
          float heightField=skin*fine*(.000041*pore+.00006*wrinkles)-.009*breach-.005*trauma.y+.00037*hair*strand+cloth*(.00016*weave*fine-.0013*fold-.00064*seam+.0017*hem+.00061*piping)+.000081*grain*fine+.0004*fuzz;
          vec3 vx=dFdx(-vViewPosition),vy=dFdy(-vViewPosition);
          vec3 sx=cross(vy,normal),sy=cross(normal,vx);
          float det=dot(vx,sx);
          vec3 grad=dFdx(heightField)*sx+dFdy(heightField)*sy;
          normal=normalize(normal-sign(det)*grad/max(1.e-7,abs(det)));
          float edge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
          vec3 key=normalize(mat3(viewMatrix)*vec3(-.56,.64,-.76));
          vec3 eyeRay=normalize(vViewPosition);
          float wrap=clamp((.45+dot(normal,key))/1.45,0.,1.);
          float back=pow(max(dot(-eyeRay,key),0.),3.);
          totalEmissiveRadiance+=diffuseColor.rgb*skin*(.084+.15*wrap+.71*edge*(.52+back))*vec3(1.,.43,.24);
          if(hair>.5){
            vec3 H=normalize(eyeRay+key);
            vec3 axis=vx*dFdy(skinUV.x)-vy*dFdx(skinUV.x);
            vec3 strandDir=normalize(axis+vec3(.0000001));
            float lobe=dot(H,strandDir);
            float gleam=pow(max(0.,1.-lobe*lobe),16.);
            totalEmissiveRadiance+=vec3(.19,.185,.16)*gleam*(.21+.79*wrap)*(.7+.24*strand);
          }
          float clothEdge=cloth*(.44+.27*weave*fine)*edge;
          totalEmissiveRadiance+=clothEdge*(diffuseColor.rgb+.075)*max(0.,dot(key,normal)*.78+.22);

          `,
        );
    }
  };
}
