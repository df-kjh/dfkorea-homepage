#include <metal_stdlib>
using namespace metal;
struct Params { int w,h,quality,mode; float t; };
float seed(float2 p){ float3 q=fract(float3(p.xyx)*float3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z); }
float grain(float2 p){
 float2 a=floor(p),d=fract(p);d=d*d*(3.-2.*d);
 return mix(mix(seed(a),seed(a+float2(1,0)),d.x),mix(seed(a+float2(0,1)),seed(a+1),d.x),d.y);
}
float stone(float2 p) { return .35*grain(p*1.9)+.25*grain(p*9.)+.16*grain(p*37.)+.24*grain(p*121.); }
float edge(float v,float w,float aa){return 1.-smoothstep(w-aa,w+aa,abs(v));}
float3 ray(float2 uv,float3 dir,float f){
 float3 z=normalize(dir),x=normalize(cross(float3(0,1,0),z)),y=cross(z,x);
 return normalize(z*f+x*uv.x+y*uv.y);
}
constant float3 gold=float3(1.,.54,.208);
constant float3 blue=float3(.29,.596,1.);
constant float3 alabaster=float3(1.,.85,.63);
constant float3 ice=float3(.67,.87,1.);
float3 hall(float3 o,float3 d,float t,float aa){
 float dist=min((9.-o.z)/max(.01,d.z),min((sign(d.x)*13.-o.x)/d.x,(9.2-o.y)/max(.001,d.y)));
 float3 p=o+dist*d; float3 c;
 float wall=abs(p.x)>12.99?p.z+22:p.x;
 float m=grain(float2(wall*.35,p.y*1.4)); float ao=smoothstep(0.,.8,min(p.y,9.2-p.y));
 float backs=max(0.,1.-abs(p.x+5.)*.2);
 if(p.y>9.18){
 float slat=fract((p.x+p.z*.15)*4.);
 c=float3(.006,.009,.016)*(.18+.82*smoothstep(.1,.2,slat))*(.55+m*.45);
 c+=.006*max(0.,cos(1.48*p.x));
 }else{
 float rib=fract(wall*5.3);
 float value=mix(.13,.86,smoothstep(.05,.45,rib))*(1.-.8*smoothstep(.82,.87,rib));
 float2 uv=float2(wall,p.y);
 float line=abs(fract(wall/3.+.5)-.5)*3.;
 c=(.004+.007*m)*float3(.6,.73,1.)*(.27+.73*ao);
 if(wall>2.0) c*=.55+value;
 c+=.014*gold*exp(-p.y*.42)*(.4+value)*(.5+.5*cos(wall*1.3));
 c+=.035*blue*exp(-line*line/(.12+p.y*.15))*(1.-smoothstep(0.,8.,p.y))*(.5+value);
 c*=1.-.86*edge(line,.022,.014);
 c+=edge(p.y-.086,.011,.01)*(.32*gold+.025)*smoothstep(1.,3.,wall);
 c+=blue*.009*exp(-.3*p.y);
 }
 // Each depth slice intersects one line of independently suspended glass luminaires.
 for(int j=14;j>=0;j-=2){
  float z=-2.7+.355*float(j), k=(z-o.z)/d.z;
  float2 a=o.xy+d.xy*k;
  float id=round((a.x-.07*(j%2))/.171);
  float x=id*.171+.07*(j%2),y=a.y;
  float dx=abs(x-a.x), pix=aa*k;
  float u=(x-3.2)/6.8;
  if(abs(u)>1.||u*u+z*z/8.7>1.)continue;
  float phase=x*.73+z*.74+.23*t;
  float axis=4.18+1.23*sin(phase)+.36*cos(1.21*x-z*.38+t*.41)+.22*z;
  float len=.47+.92*(.5+.5*cos(phase+.36*z+.2*t))+.27*(.5+.5*sin(x*.8-z));
  float v=abs(y-axis)-len;
  float3 lamp=mix(float3(.13,.456,1.),float3(1.,.47,.132),smoothstep(-1.4,1.7,z*.6+.58*cos(x*.6)+.25-.65*sin(t*.41)));
  float s=sin(phase*.63-t*1.75);
  float intensity=(.024+1.11*powr(.5+.5*s,2.4))*(.76+.49*seed(float2(id,j)))*(.8+.2*cos(z*2.+x*1.2));
  if(y>axis+len)c=mix(c,float3(.008,.013,.025),edge(dx,.0024,pix)*.65);
  if(v>.23)continue;
  float body=edge(dx,.026,pix)*edge(max(v,0.),.084,pix);
  c=mix(c,float3(.014,.016,.024)+lamp*(.34*edge(dx-.017,.003,pix)+.034)*intensity,body);
  float glass=edge(dx,.022,pix)*edge(max(v,0.),.008,pix);
  c=mix(c,lamp*intensity*(.44+2.38*edge(dx,.013,pix)+.52*edge(dx-.019,.002,pix)),glass);
  float outside=length(float2(dx,max(0.,v)));
  c+=lamp*intensity*(.28*exp(-outside*35.)+.032*exp(-outside*10.));
 }
 return c;
}
float3 wave(float2 uv,float t,float aa){
 float3 o=float3(-1.8+3.8*t,2.75+.53*t,-7.6+1.04*t);
 float3 d=ray(uv,float3(-.087-o.x*.105,.184-.045*t,1.),1.27);
 float refl=0;float3 ground=0;
 if(d.y<0.){
 float3 p=o-d*(o.y/d.y);
 if(p.z<9.&&abs(p.x)<13.){
 float v=stone(p.xz);float seams=min(abs(fract(p.x*.55)-.5),abs(fract(p.z*.55)-.5));
 ground=float3(.037,.053,.084)*(.06+.24*v)*(.25+.75*smoothstep(.001,.005,seams));
 refl=.38*(.55+v)*smoothstep(.0,.006,seams);
 d.y=abs(d.y);o.y=-o.y;
 d.x+=(grain(p.xz*float2(98.,7.))-.5)*.008;
 d.y+=(grain(p.xz*float2(65.,9.))-.5)*.021;
 }}
 float3 c=hall(o,d,t*5.,aa);
 return refl>0?ground+c*refl:c;
}
// An orthogonal matrix of ceramic LED carriers and their metal contacts.
// Lens sampling moves the focus plane through the exposed phosphor.
float3 die(float2 uv,float t,float aa,float2 lens){
 float3 o=float3(1.3+2.1*t,2.24-.69*t,-4.1+1.32*t);
 float3 target=float3(-1.16+2.1*t,.1,.18+.75*t);
 float3 d=ray(uv,target-o,2.8);
 float focus=length(target-o)+.43*sin(4.*t);
 float3 hit=o+d*focus;
 o.xz+=lens*.17;
 d=normalize(hit-o);
 float2 p=o.xz-d.xz*(o.y/d.y);
 float unit=1.35;
 float2 cell=round(p/unit);
 float2 local=p-cell*unit;
 float2 q=abs(local);
 float h=max(q.x,q.y);
 float fall=smoothstep(-3.,3.,p.x+1.)*exp(-.05*abs(p.y));
 float3 metal=float3(.24,.38,.53)*(.05+.28*powr(.5+.5*cos(1.1*p.x-.55*p.y+2.*t),8.));
 float3 c=metal*(.52+.48*grain(p*float2(2.,340.)));
 float x=abs(fract(p.x/.135)-.5);
 c*=.5+.5*smoothstep(.006,.03,x);
 c+=edge(q.x-.48,.008,.004)*float3(.12,.18,.24);
 c+=edge(q.y-.45,.009,.004)*edge(q.x,.24,.005)*metal*1.3;
 c*=.24+.76*smoothstep(.27,.56,h);
 c+=edge(h-.325,.006,.004)*(.04+.12*gold);
 c+=edge(q.x-.25,.14,.003)*edge(q.y,.134,.004)*alabaster*(.25+.12*grain(p*100.));
 float lit=smoothstep(-.22,.26,10.*t-1.-cell.y-abs(cell.x-2.)*.42);
 float3 temp=mix(gold*.75,ice,.4+.38*sin(cell.y*.53+t*3.));
 float3 light=temp*(.048+lit*(.84+.63*seed(cell)));
 // Side wall and raised enamelled body cast a close contact shadow.
 float2 top=p-d.xz*(.096/d.y)-cell*unit;
 float2 qa=abs(top); float b=length(max(qa-.207,0.))-.04;
 if(b<.012||h<.235){
 c=metal*1.42;
 if(b<0.){
 c=metal*3.+light*.054;
 c+=float3(.2,.34,.5)*edge(b,.007,.003);
 float r=length(top);
 c+=.3*light*edge(r-.17,.008,.005);
 if(r<.159){
  float2 xy=top/.16;
  float3 normal=float3(xy.x,sqrt(max(.0,1.-dot(xy,xy))),xy.y);
  float3 mirror=reflect(d,normal);
  c=light*(.38+.9*normal.y)+.12*metal;
  c+=edge(mirror.z-.65,.035,.016)*float3(1.,1.,1.2)*1.6;
  c+=edge(mirror.x+.45,.09,.02)*ice*.44;
  c+=edge(max(qa.x,qa.y),.09,.005)*light*.72;
  c*=1.-.23*edge(qa.x-.06,.003,.002);
 }
 }
 }
 c+=light*(.4*exp(-5.8*length(top))+.016);
 return c*(.14+fall);
}
// A sequence of recessed linear lights, cut stone walls and polished flooring.
float3 corridor(float2 uv,float t,float aa){
 float3 o=float3(-1.75+1.6*t,1.38+.28*t,-3.+7.5*t);
 float3 d=ray(uv,float3(-.60+.14*t,.064,1.),1.38);
 float3 ground=0;float spec=0;
 if(d.y<0){
 float L=-o.y/d.y;
 float3 g=o+d*L;
 if(abs(g.x)<5. && g.z<42.){
 float seam=min(abs(fract(g.x*.66)-.5),abs(fract(g.z*.66)-.5));
 float v=stone(g.xz);
 ground=(.009+.043*v)*alabaster*(.4+smoothstep(.001,.004,seam)*.6);
 spec=(.15+.24*v)*(.35+.65*smoothstep(.0001,.005,seam));
 d.y=-d.y+.004*(grain(g.xz*float2(119,4))-.5);
 d.x+=.008*(grain(g.xz*float2(220,27))-.5);
 o.y=-o.y;
 }}
 float K=min((42.-o.z)/d.z,min((sign(d.x)*5.-o.x)/d.x,(5.7-o.y)/max(.00001,d.y)));
 float3 p=o+K*d;
 float pitch=2.72;
 float panel=round(p.z/pitch);
 float localZ=p.z-panel*pitch;
 float A=K*aa;
 float3 light=mix(float3(1.,.68,.389),ice*.6,smoothstep(12.,26.,p.z));
 float lightOn=.17+.83*smoothstep(-1.,1.,5.+t*12.-panel);
 float3 c;
 if(p.z>41.99){
 c=ice*.18;
 c*=.26+.74*step(.04,abs(fract(p.x*.58)-.5));
 }else if(p.y>5.69){
 float strip=abs(fract(p.x*4.)-.5);
 c=float3(.049,.055,.067)*(.4+.6*smoothstep(.02,.14,strip))*(.58+.42*stone(p.xz));
 float edgeX=abs(abs(p.x)-4.86);
 c+=light*lightOn*(3.*edge(edgeX,.042,A)+.93*exp(-edgeX*4.));
 c+=light*lightOn*(2.5*edge(localZ,.035,A)+.26*exp(-abs(localZ)*5.));
 c+=.07*blue*exp(-abs(p.x)*1.2);
 }else{
 float2 wall=float2(p.z,p.y);
 float v=stone(wall*float2(1.,.46));
 float shadow=exp(-max(0.,localZ)*3.)*step(0.,localZ);
 float volume=exp(-abs(localZ)*1.45);
 float bevel=abs(localZ);
 float relief=fract(p.z*14.5);
 float seam=abs(fract(p.y*.52)-.5);
 float texture=(.32+1.03*v)*(.7+.3*smoothstep(.0,.1,seam));
 float strength=.068+.68*exp(-abs(p.y-5.7)*1.4)+.25*exp(-abs(p.y)*2.3);
 c=light*lightOn*texture*strength*(.27+.73*volume);
 if(d.x<0.)c*=.04+.27*smoothstep(.025,.43,relief);
 c+=light*lightOn*texture*shadow*.36;
 c*=.42+.58*smoothstep(.0,.01,seam);
 c*=1.-.83*edge(bevel,.085,A);
 c+=light*lightOn*(2.7*edge(localZ-.06,.021,A)+.22*exp(-abs(localZ)*9.));
 c+=gold*(edge(p.y-.09,.012,A)*1.27+.04*exp(-p.y*3.));
 c+=blue*.014; if(d.x<0.) c*=.16;
 }
 c=mix(c,blue*.105,smoothstep(6.,44.,K));
 return spec>0.?ground+spec*c:c;
}

kernel void expose(constant Params &p [[buffer(0)]],device half4 *a [[buffer(1)]],uint2 coord [[thread_position_in_grid]]){
 int ix=coord.y*p.w+coord.x;
 float3 c=0;
 for(int j=0;j<p.quality;j++){
 float2 jitter=p.quality==1?float2(.5):fract(float2(.754877,.569841)*j+.5);
 float2 uv=(float2(coord)+jitter-float2(p.w,p.h)*.5)*float2(2.,-2.)/p.h;
 if(p.mode==0) c+=wave(uv,p.t,1./p.h);
 else if(p.mode==1) {
 float phi=2.39996*j+seed(float2(coord))*6.283;
 float2 lens=float2(cos(phi),sin(phi))*sqrt((j+.5)/p.quality);
 c+=die(uv,p.t,1./p.h,lens);
 } else c+=corridor(uv,p.t,1./p.h);
 }
 a[ix]=half4(half3(c/float(p.quality)),1.);
}
kernel void glow(constant Params &p [[buffer(0)]],device half4 *a [[buffer(1)]],device half4 *b [[buffer(2)]],device half4 *f [[buffer(3)]],uint2 u [[thread_position_in_grid]]){
 float3 c=0,g=0;
 for(int i=-15;i<=15;i++){
 float x=i/15.;
 c+=float3(a[u.y*p.w+clamp(int(u.x)+int(x*p.h*.018),0,p.w-1)].xyz)*exp(-4.*x*x);
 g+=float3(a[u.y*p.w+clamp(int(u.x)+int(x*p.h*.115),0,p.w-1)].xyz)*exp(-3.*x*x);
 }
 b[u.y*p.w+u.x]=half4(half3(c*.0755),1.);
 f[u.y*p.w+u.x]=half4(half3(g*.066),1.);
}
kernel void printFrame(constant Params &p [[buffer(0)]],device half4 *a [[buffer(1)]],device half4 *b [[buffer(2)]],device half4 *f [[buffer(3)]],device uchar4 *out [[buffer(4)]],uint2 u [[thread_position_in_grid]]){
 int ix=u.y*p.w+u.x;float3 c=float3(a[ix].xyz);
 float3 glow=0,bloom=0;
 for(int i=-15;i<=15;i++){
 float x=i/15.;
 glow+=float3(b[clamp(int(u.y)+int(x*p.h*.018),0,p.h-1)*p.w+u.x].xyz)*exp(-4.*x*x);
 bloom+=float3(f[clamp(int(u.y)+int(x*p.h*.115),0,p.h-1)*p.w+u.x].xyz)*exp(-3.*x*x);
 }
 c+=glow*.023+bloom*.027;
 float2 v=(float2(u)/float2(p.w,p.h)-.5);
 c*=.96-.77*dot(v,v);
 c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);
 c=powr(c,float3(.46));
 out[ix]=uchar4(uchar3(clamp(c*255.+(seed(float2(u))-.5)*2.,0.,255.)),255);
}
