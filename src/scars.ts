// Bind space keeps the mark on the animated surface. The channels hold
// contusion, cuts, soot and broken plating. Edge noise follows the wound.
export const scars = `
uniform highp sampler2D incidents;
varying float woundRow;
float speck(vec3 p){
 vec3 f=fract(p*vec3(.133,.171,.157));
 f+=dot(f,f.yzx+31.32);
 return fract((f.x+f.y)*f.z);
}
vec4 evidence(vec3 p){
 vec4 injury=vec4(0.);
 vec3 q=floor(p*191.);
 float noise=speck(q)-.5;
 float uneven=sin(p.x*65.+sin(p.y*143.+p.z*18.))*.061+noise*.21;
 for(int i=0;i<8;i++){
  vec4 site=texelFetch(incidents,ivec2(i,int(woundRow+.1)),0);
  if(site.w==0.)break;
  float strength=fract(site.w);
  float radius=(.083+.151*strength)*(site.y>1.72?.64:1.);
  vec3 d=(p-site.xyz)/radius;
  float r=dot(d,d);
  if(r>2.2)continue;
  int kind=int(site.w);
  float spread=sqrt(r)+uneven;
  float bruise=1.-smoothstep(.21,1.25,spread);
  float slash=d.y+sign(site.x)*d.x*.63+.056*sin(d.x*15.);
  float groove=min(abs(slash),.06+abs(slash-.29+.08*d.x))+.29*uneven;
  float open=1.-smoothstep(.028,kind==1?.16:.24,kind==1?groove:spread);
  float drip=abs(d.x+.08*sin(d.y*8.))+.034*noise;
  if(kind!=2&&d.y<0.)open=max(open,.79*(1.-smoothstep(.02,.083,drip)));
  float burn=kind==2?1.-smoothstep(.1,1.06,spread):0.;
  float crack=1.-smoothstep(.011,.055,abs(sin(atan(d.y,d.x+.00001)*3.+r*3.+uneven)*sqrt(r)));
  injury=max(injury,vec4(bruise*strength,open*bruise*(kind==0?strength:1.),burn,bruise*(.71*open+.65*crack)));
 }
 return injury;
}
`;
