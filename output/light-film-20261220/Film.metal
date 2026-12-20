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

// All dimensions in metres. DF-MOL-40 has a 1200 x 58 x 60 mm
// extruded body with a curved opal lens and an inset end plate.
enum Material { slab, wall, column, lintel, rail, hanger, bumper, service, lamp, diffuser, panel };
struct Hit { float t; float3 n, q; Material mat; float id; };
void block(thread Hit &h,float3 o,float3 inv,float3 center,float3 ext,Material mat,float id=0.) {
 float3 a=(center-o)*inv, b=abs(inv)*ext;
 float3 v=a-b,u=a+b;
 float near=max(v.x,max(v.y,v.z));
 if(near>.0001 && near<h.t && near<min(u.x,min(u.y,u.z))){
  h.t=near; h.n=-sign(inv)*step(near,v);
  h.q=o-center+near/inv; h.mat=mat; h.id=id;
 }
}
float period(float x,float pitch){return x-pitch*round(x/pitch);}
float sq(float x){return x*x;}
float circuit(float z,float t){
 float lead=1.38+.39*t*t+2.26*t;
 return .028+.972*smoothstep(-2.4,1.,lead-z);
}
// A circular segment meets the milled seat of the housing. Bulbs are
// instanced separately so the cap interrupts the light at every joint.
void luminaire(thread Hit &h,float3 o,float3 d,float3 inv,float x,float y,float z,float lengthZ,float width,bool mold) {
 float3 origin=float3(x,y,z);
 float3 a=o-origin;
 block(h,o,inv,origin+float3(0,.02,0),float3(width,mold?.02:.012,lengthZ),lamp,mold?1.:0.);
 float radius=mold?.034:.047;
 float offset=mold?.017:.028;
 float2 u=a.xy-float2(0,offset);
 float A=dot(d.xy,d.xy),B=dot(u,d.xy),det=B*B-A*(dot(u,u)-radius*radius);
 if(det>0.){
  float k=(-B-sqrt(det))/A;
  float3 q=a+d*k;
  if(k>0. && k<h.t && abs(q.z)<lengthZ && q.y<.001 && abs(q.x)<width+.001){
   h.t=k; h.n=normalize(float3(q.xy-float2(0,offset),0));
   h.q=q; h.mat=diffuser; h.id=mold?1.:0.;
  }
 }
 // Flat moulded end cap follows the curved cross-section.
 float cap=(sign(-d.z)*lengthZ-a.z)*inv.z;
 float3 q=a+d*cap;
 if(cap>0 && cap<h.t && q.y<=.001 && sq(q.x)+sq(q.y-offset)<sq(radius)){
  h.t=cap; h.n=float3(0,0,-sign(d.z));h.q=q;h.mat=diffuser;h.id=mold?1.:0.;
 }
}
float stripeB1(float2 p,float aa) {
 // B and 1 are laid out in physical coordinates on both sides of a pier.
 float2 q=float2(p.x+.139,abs(p.y)-.101);
 float r=length(float2(max(q.x,0.),q.y));
 float b=max(edge(r-.077,.03,aa)*smoothstep(-.107,-.103,q.x),edge(q.x+.084,.03,aa)*edge(p.y,.207,aa));
 float one=max(edge(p.x-.114,.032,aa)*edge(p.y,.207,aa),edge(p.y-.112-p.x*.71,.033,aa)*edge(p.x-.053,.05,aa));
 return max(b,one);
}
constant float3 steel=float3(.28,.471,.794);
constant float3 neutral=float3(.87,.929,1.);
constant float3 amber=float3(1.,.334,.045);
// Share the same pier geometry for primary and floor-reflection rays.
void parkingBay(thread Hit &h,float3 o,float3 d,float3 inv,float z){
  float side=sign(d.x);
  if((side*3.35-o.x)*inv.x<h.t){
   block(h,o,inv,float3(side*3.83,1.65,z),float3(.408,1.65,.408),column);
   block(h,o,inv,float3(side*3.83,.083,z),float3(.475,.083,.475),bumper,1.);
   block(h,o,inv,float3(side*9.93,1.65,z),float3(.39,1.65,.39),column);
   for(int j=-1;j<=1;j+=2)block(h,o,inv,float3(side*8.41,.063,z+1.5*j),float3(.085,.063,.69),bumper);
  }
}
float3 structure(float3 o,float3 d,float t,float aa){
 float3 inv=1./d;
 float3 span=float3((sign(d.x)*12.-o.x)*inv.x,(4.22-o.y)*inv.y,(75.-o.z)*inv.z);
 float farWall=min(span.x,span.z);
 Hit h={farWall,float3(1,0,0),0.,wall,0};
 if(d.y>0. && span.y<farWall){ h.t=span.y; h.mat=slab; }
 // Service pipes and the continuous profiled suspension channel.
 if(d.y>0.){
  for(int side=-1;side<=1;side+=2){
   for(int j=0;j<4;j++){
    float r=j==0?.087:.035;
    float2 a=o.xy-float2(side*(1.82+.195*j),3.405+r);
    float A=dot(d.xy,d.xy),B=dot(a,d.xy),det=B*B-A*(dot(a,a)-r*r);
    if(det>0){
     float k=(-B-sqrt(det))/A;
     if(k>0 && k<h.t){h.t=k;h.mat=service;h.id=j;h.n=float3(normalize(a+k*d.xy),0);}
    }
   }
   block(h,o,inv,float3(side*3.83,3.59,35),float3(.45,.43,40),lintel);
   block(h,o,inv,float3(side*.095,3.08,35),float3(.015,.066,40),rail);
  }
  block(h,o,inv,float3(0,3.016,35),float3(.092,.016,40),rail);
  if(o.z<3.61) for(int i=0;i<3;i++)
   luminaire(h,o,d,inv,0.,2.96,.6+1.2*i,.599,.029,true);
 }
 // Traverse bays front to back. Stop at the first fully occluded bay.
 for(int i=max(0,int(floor(o.z/6.)));i<13;i++){
  float z=i*6.+3.;
  if((z-3.-o.z)*inv.z>h.t)break;
  if(d.y>0.){
   block(h,o,inv,float3(0,3.91,z),float3(12,.31,.285),lintel);
   block(h,o,inv,float3(0,3.65,z+3.),float3(12,.044,.048),service,2.);
   for(int s=-1;s<=1;s+=2){
    block(h,o,inv,float3(.077*s,3.34,z),float3(.008,.28,.008),hanger);
    block(h,o,inv,float3(s*6.52,3.13,z),float3(.062,.06,1.64),rail);
    block(h,o,inv,float3(s*6.52,3.064,z),float3(.055,.019,1.61),diffuser,2.);
    block(h,o,inv,float3(s*6.52,3.39,z),float3(.016,.21,.016),hanger);
   }
   for(int j=0;j<3;j++){
    float mid=z+2.*(j-1);
    if(mid>3.61)luminaire(h,o,d,inv,0.,2.976,mid,.6,.038,false);
   }
  }
  parkingBay(h,o,d,inv,z);
 }
 float3 p=o+h.t*d;
 float z0=period(p.z-3.,6.),x=abs(p.x),y=p.y;
 float pix=max(.00001,h.t*aa);
 float lit=circuit(p.z-z0,t);
 float3 c=0;
 float intensity=.07+.93*lit;
 if(h.mat==lamp || h.mat==diffuser){
  bool mold=h.id==1.;
  float3 q=h.q;
  float cap=mold?.58:.6-(q.z<0?.066:.012);
  float glass=1.-smoothstep(cap-pix,cap+pix,abs(q.z));
  float fres=powr(max(0.,1.+dot(h.n,d)),3.);
  float level=circuit(p.z-q.z,t);
  if(h.mat==diffuser){
   float s=abs(h.n.x);
   float3 body=neutral*(.204+.28*fres+.2*level);
   body+=.42*edge(abs(q.z)-cap-.002,.001,pix);
   float bright=1.18+1.1*(1.-s)+.08*cos(440.*q.z);
   float3 lampColor=mix(float3(.83,.921,1.),float3(.69,.836,1.),s);
   c=mix(body,lampColor*(level*bright+.037+fres*.12),h.id==2.?1.:glass);
   c+=level*edge(s-.71,.019,.016)*.37;
  }else{
   float side=abs(h.n.x);
   float3 metal=steel*(.17+.5*fres+.11*sin(q.z*8.+.6))* (.68+.58*grain(q.yz*float2(3800,11)));
   float grooves=edge(abs(q.y-.003)-.012,.0011,pix)+edge(q.y+.004,.00055,pix);
   metal*=1.-.88*grooves;
   metal+=edge(q.y-.003,.0004,pix)*.2+edge(q.y+.014,.00065,pix)*.55;
   metal+=neutral*.22*exp(-sq((q.y+.02)*170.));
   float3 end=neutral*(.186+.034*grain(q.xy*860.));
   float r=length(float2(abs(q.x)-.018,q.y-.008));
   end*=1.-.93*edge(r,.0026,pix);
   end+=.43*edge(r-.0021,.00042,pix);
   end+=.105*edge(r,.0018,pix)*(1.-edge(min(abs(abs(q.x)-.018),abs(q.y-.008)),.00024,pix));
   end+=.18*edge(abs(q.x)-.0284,.00031,pix);
   float ch=abs(q.x);
   float lip=edge(ch-.026,.0019,pix)+edge(ch-.016,.0011,pix)*edge(q.y-.017,.006,pix)+edge(q.y-.022,.001,pix);
   end*=1.-.953*smoothstep(.010,.011,q.y);
   end+=steel*.29*lip*smoothstep(.010,.011,q.y);
   end+=steel*.24*edge(q.y-.013,.0006,pix)*edge(ch-.023,.004,pix);
   c=mix(end,metal,side);
   c+=.12*edge(q.y+.019,.001,pix);
  }
 }else if(h.mat==service){
  float rim=.5+.5*h.n.x;
  c=h.id==0?float3(.12,.028,.011):steel*.118;
  c*=.24+1.26*powr(rim,2.)+.46*abs(h.n.y);
  c+=.33*exp(-sq((rim-.29)*14.));
  if(abs(period(p.z,1.5))<.042)c=steel*(.23+.33*rim);
  c*=.57*intensity;
 }else if(h.mat==rail||h.mat==hanger){
  c=steel*intensity*(.042+.083*abs(h.n.x)+.045*grain(p.yz*float2(900,6)));
  c+=edge(h.q.y+.058,.002,pix)*.11;
  if(h.n.x!=0.) c+=edge(period(p.z,.08),.009,pix)*edge(h.q.y,.025,pix)*.032;
 }else if(h.mat==slab||h.mat==lintel){
  float pattern=stone(p.xz+p.yy);
  float seam=min(abs(period(p.x,1.2)),abs(period(p.z,.8)));
  c=steel*(.024+.087*pattern)*intensity;
  c*=.26+.74*smoothstep(.0,.035,seam);
  c*=.42+.58*smoothstep(.21,.94,abs(z0));
  if(h.mat==lintel)c*=.21+.64*smoothstep(.1,.6,4.22-y);
  c+=.013*blue*exp(-x);
  float ao=abs(x-3.83);
  c*=.27+.51*smoothstep(.41,.92,ao);
  c*=.38+.62*smoothstep(0.,.21,abs(3.6-y)+abs(abs(z0)-.285));
 }else if(h.mat==column){
  float u=h.n.z!=0.?h.q.x:-h.q.z*sign(p.x);
  float relief=stone(float2(u,y)*float2(2.,.63));
  float light=.094+.19*abs(h.n.x)+.23*exp(-sq((y-2.52)*1.48));
  c=neutral*(.48+.71*relief)*light;
  if(y<2.27)c=steel*.081*(.38+.81*relief);
  if(y<.47)c=neutral*.051;
  c=mix(c,amber*.51,edge(y-2.233,.048,pix)+edge(y-.531,.012,pix));
  if(h.n.z!=0. && x<6.){
   c=mix(c,neutral*.82,stripeB1(float2(u,y-1.72),pix));
  }else{
   float dash=edge(y-1.676-.64*u,.064,pix)+edge(y-1.394-.64*u,.064,pix);
   c=mix(c,amber*.66,dash);
  }
  c*=.4+.6*smoothstep(0.,.31,3.17-y);
  c+=neutral*.09*edge(y-.35,.1,pix)*edge(abs(u)-.295,.033,pix);
  c+=.086*edge(abs(u)-.398,.008,pix);
  c*=intensity*(.4+.6*abs(h.n.x))*(.08+.92*smoothstep(.13,.54,y)*smoothstep(.0,.64,3.19-y));
 }else if(h.mat==bumper){
  c=steel*.019;
  if(h.id==0 && abs(h.q.z)>.29 && abs(h.q.z)<.53)c=.28*amber;
  c*=intensity;
 }else{
  float u=p.z>=74.99?p.x:p.z;
  float v=period(u,6.);
  c=steel*(.026+.088*stone(float2(u,y)))*(.13+.87*lit);
  c*=.4+.6*smoothstep(.0,.08,abs(v));
  c+=amber*(.12+.38*lit)*edge(y-1.2,.052,pix);
  c+=alabaster*lit*exp(-abs(v)*1.2)*(.19+2.*edge(v,.042,pix))*edge(y-2.,1.44,pix);
  c+=.053*blue*exp(-.5*y);
 }
 float fog=1.-exp(-h.t*.014);
 return mix(c*(h.mat==lamp || h.mat==diffuser?1.:.63),steel*(.046+.018*lit),fog);
}
float3 travel(float2 uv,float t,float aa,float2 lens){
 // Integrate a short shutter exposure around each scroll position.
 float s=t*12.;
 float pull=smoothstep(1.25,7.6,s),wide=smoothstep(5.,9.8,s);
 float z=-.19+.158*s+.112*s*s+.285*sq(max(s-4.5,0.));
 float3 o=float3(.114+.77*pull-.94*wide+.33*sin(s*.84)*wide,2.918-.50*pull-1.08*wide,z);
 float3 aim=float3(-o.x*(1.+.12*pull*(1.-wide)),(2.96-o.y)*mix(1.,.17,wide),.185+.15*s+1.44*pull+3.4*wide);
 float roll=-.193*(1.-smoothstep(0.,6.4,s));
 float2 rot=float2(cos(roll),sin(roll));
 uv=float2(dot(rot,uv),dot(float2(-rot.y,rot.x),uv));
 float3 d=ray(uv,aim,3.15-1.54*smoothstep(.2,8.,s));
 float3 target=o+d*length(aim);
 o.xy+=lens*.0025*(1.-pull);
 d=normalize(target-o);
 if(d.y<0.){
  float k=-o.y/d.y;
  float3 p=o+k*d;
  // Do not fold the floor onto the front faces of piers or wheel stops.
  // Occluders are only checked for rays reaching the parking bays.
  if(abs(p.x)>3.35){
   Hit occluder={k,0.,0.,wall,0.};
   for(int i=max(0,int(floor(o.z/6.)));i<13;i++){
    float mid=6.*i+3.;
    if(mid>p.z+3.)break;
    parkingBay(occluder,o,d,1./d,mid);
    if(occluder.t<k)return structure(o,d,s,aa);
   }
  }
  if(abs(p.x)<12. && p.z<75.){
   float x=abs(p.x),z0=period(p.z-3.,6.),pix=min(.035,k*aa);
   float v=stone(p.xz);
   float occl=smoothstep(.0,1.22,length(max(abs(float2(x-3.83,z0))-.44,0.)));
   float lin=circuit(p.z,s);
   float pool=exp(-sq(x*.41))+.7*exp(-sq((x-6.52)*.62));
   float3 c=steel*(.016+.023*v+.053*pool)*(.15+.85*lin);
   c*=.58+.42*smoothstep(.0,.9,abs(z0));
   c+=lin*float3(.17,.27,.41)*exp(-sq(x*.41)-sq(period(p.z-1.,2.)*.79))*.088;
   float marking=edge(x-2.91,.054,pix);
   float slots=edge(period(p.z,3.),.055,pix)*step(3.25,x)*step(x,9.47);
   float amberLine=edge(x-3.15,.022,pix);
   float arrowZ=period(p.z-3.,12.);
   float arrow=max(edge(x,.135,pix)*edge(arrowZ+.44,.87,pix),
     edge(x+arrowZ*.59-.81,.166,pix)*edge(arrowZ-.596,.675,pix));
   c+=neutral*(slots+marking+arrow)*(.18+.28*lin)+amber*amberLine*lin;
   c*=.66+.67*v;
   c*=.75+.25*smoothstep(0.,.03,min(abs(z0),abs(x-3.)));
   c*=.22+.78*occl;
   c*=.28+.72*smoothstep(.0,.4,length(max(abs(float2(x-8.41,abs(z0)-1.5))-float2(.085,.69),0.)));
   // Trace the reflected ray from the contact point to keep the paint
   // underneath the moving reflection, including reverse scrubbing.
   d.y=-d.y+.022*(grain(p.xz*float2(27,56))-.5);
   d.x+=.013*(grain(p.xz*float2(31,14))-.5);
   d.xy+=lens*float2(.004,.008);
   float refl=.057+.295*powr(1.-abs(d.y),2.);
   return c+refl*structure(p,d,s,aa);
  }
 }
 return structure(o,d,s,aa);
}

kernel void expose(constant Params &p [[buffer(0)]],device half4 *a [[buffer(1)]],uint2 coord [[thread_position_in_grid]]){
 int ix=coord.y*p.w+coord.x;
 float3 c=0;
 for(int j=0;j<p.quality;j++){
 float2 jitter=p.quality==1?float2(.5):fract(float2(.754877,.569841)*j+.5);
 float2 uv=(float2(coord)+jitter-float2(p.w,p.h)*.5)*float2(2.,-2.)/p.h;
 if(p.mode==0) c+=wave(uv,p.t,1./p.h);
 else if(p.mode==1 || p.mode==3) {
 float phi=2.39996*j+seed(float2(coord))*6.283;
 float2 lens=float2(cos(phi),sin(phi))*sqrt((j+.5)/p.quality);
 c+=p.mode==1?die(uv,p.t,1./p.h,lens):travel(uv,p.t+(float(j)+.5-p.quality*.5)/(p.quality*1080.),1./p.h,lens);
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
