// Pixel rays end at the nearest opaque surface. Density is advected in
// world space so it stays registered to the map during a camera cut.
export const radiance = /* glsl */ `
uniform highp sampler3D clouds;
uniform highp sampler2DShadow sunDepth;
uniform mat4 lightSpace;
uniform mat3 toWorld;
uniform vec3 origin;
uniform vec2 lensSize;
uniform float seconds,quality,dusk;uniform vec3 solar;
uniform vec4 lights[2],plumes[3];
uniform vec3 hues[2];
uniform vec2 lowPixel;
float depthAt(vec2 uv){
 return near*far/(far-texture2D(zBuf,uv).r*(far-near));
}
vec3 viewPoint(vec2 uv,float d){return vec3((uv*2.-1.)*lensSize,-1.)*d;}
vec3 tangentAt(vec2 o,vec3 P){
 float a=depthAt(st+o),b=depthAt(st-o);
 return abs(a+P.z)<abs(b+P.z)?viewPoint(st+o,a)-P:P-viewPoint(st-o,b);
}
float sunlit(vec3 w){
 vec3 uv=(lightSpace*vec4(w,1.)).xyz;
 float edge=max(abs(uv.x-.5),abs(uv.y-.5));
 float light=texture(sunDepth,vec3(uv.xy,uv.z-.00043));
 return mix(light,1.,smoothstep(.42,.5,edge));
}
// Integrate the visible hemisphere using the actual HDR color of nearby
// surfaces. An inner & outer radius bound haloing at silhouette edges.
vec3 bounce(vec3 P,vec3 N,float noise){
 vec3 sum=vec3(0.);
 float occ=0.;
 float scale=clamp(.98/-P.z,.012,.23);
 float theta=noise*1.29;
 vec2 v=vec2(cos(theta),sin(theta));
 int n=quality>2.5?24:quality>1.5?14:8;
 for(int i=0;i<24;i++){
   if(i>=n)break;
   float f=(float(i)+.67)/float(n);
   vec2 tap=clamp(st+v*scale*(.03+.53*f*f)/lensSize,vec2(0.),vec2(1.));
   vec3 D=viewPoint(tap,depthAt(tap))-P;
   float l=dot(D,D);
   float c=max(0.,dot(N,D)*inversesqrt(.00017+l)-.09);
   float w=c*(1.-smoothstep(.04,1.38,l));
   sum+=min(vec3(4.),texture2D(frame,tap).rgb)*w;
   occ+=w;
   v=mat2(-.737,.676,-.676,-.737)*v;
 }
 vec3 albedo=texture2D(frame,st).rgb;
 return (sum*(.24+.41*sqrt(max(vec3(0.),albedo)))-min(vec3(1.),albedo)*occ*.86)/float(n);
}
void main(){
 float d=depthAt(st);
 vec3 P=viewPoint(st,d);
 vec3 V=normalize(toWorld*P);
 vec3 point=origin+toWorld*P;
 float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 vec3 extra=vec3(0.);
 if(d<38.){
   vec3 N=normalize(cross(tangentAt(vec2(pixel.x,0.),P),tangentAt(vec2(0.,pixel.y),P))+vec3(0.,0.,1.e-9));
   extra=bounce(P,N,noise)*(1.-smoothstep(21.,38.,d));
   // Short screen-space march across level, icy patches.
   if(biome==1.&&quality>=2.&&abs(point.y)<.11&&(toWorld*N).y>.94){
     vec3 R=reflect(normalize(P),N);
     for(int i=1;i<=14;i++){
       float t=float(i)*(.052+.019*float(i));
       vec3 q=P+t*R;
       if(q.z>-.12)break;
       vec2 uv=.5-.5*q.xy/(q.z*lensSize);
       if(any(lessThan(uv,vec2(.0)))||any(greaterThan(uv,vec2(1.)))) break;
       float delta=-q.z-depthAt(uv);
       if(delta>.016&&delta<.09+.13*t){
         float sheen=pow(1.-max(0.,dot(normalize(-P),N)),2.);
         extra+=.42*sheen*(min(vec3(2.),texture2D(frame,uv).rgb)-texture2D(frame,st).rgb);
         break;
       }
     }
   }
 }
 bool forest=biome>1.5,ice=biome==1.;
 vec3 sky=forest?vec3(.31,.48,.53):ice?vec3(.52,.68,.96):vec3(.67,.37,.22);
 vec3 sun=forest?vec3(1.38,1.15,.61):ice?vec3(.86,.95,1.16):vec3(1.65,1.02,.46);
 sky=mix(sky,vec3(.179,.203,.39),dusk);
 sun=mix(sun,vec3(1.46,.47,.136),dusk);
 float phase=pow(max(0.,dot(V,solar)),5.);
 int n=quality>2.5?28:quality>1.5?16:10;
 float stepSize=min(length(P),47.)/float(n);
 float trans=1.;
 vec3 scatter=vec3(0.);
 for(int j=0;j<28;j++){
   if(j>=n)break;
   vec3 w=origin+V*(float(j)+.21+.58*noise)*stepSize;
   vec3 u=w*vec3(.046,.061,.046)-seconds*vec3(.009,.001,.005);
   vec4 field=texture(clouds,u);
   float fog=smoothstep(.25,.78,field.r);
   float base=exp(-max(w.y,0.)*(forest?.34:.18));
   float density=(forest?.023:ice?.013:.016)*(.16+base*(.19+1.28*fog));
   float sunMask=sunlit(w)*field.g;
   if(forest){
     float leaf=texture(clouds,vec3((w.xz+w.y*vec2(.84,1.08))*.081,seconds*.006)).r;
     sunMask*=.1+1.34*smoothstep(.42,.68,leaf);
   }
   float dust=0.;
   for(int k=0;k<3;k++){
     vec4 p=plumes[k];
     if(p.w<=0.)continue;
     vec3 delta=w-p.xyz;
     float r=1.1+p.w*1.63;
     float radial=dot(delta,delta)/(r*r);
     if(radial<1.){
       float detail=texture(clouds,delta*.16-vec3(.15,.24,0.)*p.w).r;
       dust+=.53*smoothstep(.25,4.7,length(w-origin))*(1.-smoothstep(.19,1.,radial))*smoothstep(.22,.72,detail)*(1.-smoothstep(.15,2.9,p.w));
     }
   }
   vec3 source=sky*.43+sun*sunMask*(.71-.32*dusk+1.41*phase);
   for(int k=0;k<2;k++){
     vec3 off=w-lights[k].xyz;
     source+=hues[k]*lights[k].w/(.85+dot(off,off));
   }
   float opacity=1.-exp(-stepSize*(density+dust));
   scatter+=trans*opacity*source;
   trans*=1.-opacity;
 }
 // Store the signed correction, with the original depth for a bilateral resolve.
 vec3 light=texture2D(frame,st).rgb;
 gl_FragColor=vec4(scatter+extra*trans-mix(min(light,vec3(1.35)),vec3(.27),smoothstep(3.,14.,d))*(1.-trans),d);
}
`;
