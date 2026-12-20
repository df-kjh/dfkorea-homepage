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
enum Material { slab, wall, column, lintel, rail, hanger, bumper, service, lamp, diffuser, duct, sprinkler, hydrant, guide };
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
constant float3 steel=float3(.49,.626,.79);
constant float3 neutral=float3(.94,.963,1.);
constant float3 amber=float3(1.,.462,.065);
constant float3 fire=float3(.488,.044,.021);
constant float3 ivory=float3(1.,.862,.677);
float falloff(float d,float radius){return 1./sq(1.+sq(d/radius));}

// Formwork scars, shuttering panels and recessed tie holes remain in world
// coordinates. Suppress the smallest aggregate beyond the pixel footprint.
float cement(float2 uv,float pix){
 float2 q=uv*float2(1.2,.79);
 float2 form=uv/float2(1.22,2.44);
 float2 line=abs(fract(form+.5)-.5)*float2(1.22,2.44);
 float2 tie=abs(fract(form*float2(2,4))-.5)*.61;
 float hole=length(tie);
 float paste=.68+.22*grain(uv*1.9)+.18*grain(q*7.)+.14*grain(q*21.);
 paste+=.19*(grain(uv*float2(39.,2.7))-.5)+.19*(seed(floor(form))-.5);
 paste+=(1.-smoothstep(.002,.024,pix))*(.35*(grain(uv*178.)-.5)-.32*smoothstep(.76,.88,grain(q*114.)));
 paste*=1.-.32*edge(min(line.x,line.y),.004,pix);
 paste*=1.-.58*edge(hole,.014,pix);
 paste+=.23*edge(hole-.016,.002,pix);
 return paste;
}
float stroke(float2 p,float2 a,float2 b,float w,float aa){
 float2 v=b-a;
 return edge(length(p-a-v*saturate(dot(p-a,v)/dot(v,v))),w,aa);
}
// Stencilled 0–9, rendered from arcs and strokes to avoid blurry textures
// and preserve the same markings in the reflection as in the main view.
float stencil(float2 p,int n,float aa){
 float u=abs(p.x),v=abs(p.y);
 float oval=length(float2(p.x,max(v-.042,0.)));
 float ring=length(float2(p.x,v-.052));
 float width=.014;
 if(n==0)return edge(oval-.061,width,aa);
 if(n==1)return max(edge(p.x-.014,width,aa)*edge(p.y,.115,aa),stroke(p,float2(-.032,.074),float2(.014,.103),width,aa));
 if(n==8)return edge(ring-.053,width,aa);
 if(n==4)return max(max(stroke(p,float2(-.061,-.031),float2(.018,.1),width,aa),
                         stroke(p,float2(-.061,-.031),float2(.062,-.031),width,aa)),
                         edge(p.x-.032,width,aa)*edge(p.y,.115,aa));
 if(n==7)return max(stroke(p,float2(.057,.102),float2(-.028,-.103),width,aa),edge(p.y-.103,width,aa)*edge(p.x,.067,aa));
 if(n==6||n==9){
  p*=n==6?1.:-1.;
  return max(edge(length(p+float2(0,.045))-.058,width,aa),
    max(edge(length(p-float2(0,.05))-.058,width,aa)*step(.05,p.y),edge(p.x+.058,width,aa)*edge(p.y,.052,aa)));
 }
 if(n==2)return max(max(edge(length(p-float2(0,.05))-.056,width,aa)*step(.04,p.y),
    stroke(p,float2(.055,.042),float2(-.056,-.101),width,aa)),edge(p.y+.103,width,aa)*edge(p.x,.064,aa));
 if(n==5)return max(max(edge(length(p+float2(0,.051))-.054,width,aa)*step(-.01,p.x+max(0.,-p.y-.043)*1.5),
    edge(p.x+.046,width,aa)*edge(p.y-.052,.053,aa)),edge(p.y-.103,width,aa)*edge(p.x,.059,aa));
 return edge(ring-.054,width,aa)*step(-.043,p.x);
}
float3 pierPaint(float2 uv,float z,float pix,bool face,bool inside){
 float u=uv.x,y=uv.y;
 int bay=int(floor(z/6.))+1;
 float3 albedo=mix(float3(.61,.612,.61),float3(.071,.103,.141),1.-smoothstep(1.986,1.994,y));
 if(y<.21)albedo=.049;
 float3 accent=inside?amber:float3(.65,.68,.69);
 albedo=mix(albedo,accent,edge(y-1.949,.042,pix));
 if(face && inside){
  float logo=stripeB1(float2(u,y-1.54)*1.55,pix*1.55);
  float2 q=float2(u,y-1.18);
  float id=max(stencil(q+float2(.099,0),bay/10,pix),stencil(q-float2(.099,0),bay%10,pix));
  albedo=mix(albedo,neutral,max(logo,id));
 }else if(inside){
  float band=edge(y-1.42,.195,pix);

  albedo=mix(albedo,accent,band*edge(period(u+abs(y-1.42),.26),.061,pix));
 }else{
  albedo=mix(albedo,neutral*.6,stripeB1(float2(u,y-1.46)*1.2,pix));
 }
 // Rubber corner guards with reflective tabs above the raised plinth.
 if(abs(u)>.306 && y<1.025){
  albedo=.036+.018*edge(abs(u)-.329,.003,pix);
  albedo+=.04*edge(abs(u)-.402,.003,pix);
  if(y>.5 && y<.965)albedo=mix(albedo,amber*.83,edge(period(y,.19),.042,pix));
  albedo*=1.-.7*edge(period(y,.275),.009,pix)*edge(abs(u)-.342,.008,pix);
 }
 return albedo;
}
float3 ceilingKit(Hit h,float3 p,float z0,float pix,float intensity){
 float3 c=0;
 float x=abs(p.x),y=p.y;
 float3 n=h.n;
 float bar=abs(period(p.z,3.));
 float bright=.26+.74*falloff(z0,2.25);
 if(h.mat==service){
  float rim=.5-.5*n.x*sign(p.x);
  float axial=.33+.67*falloff(period(p.z-1.,2.),1.26);
  float3 paint=h.id==0?fire*.37:h.id==3?float3(.058,.064,.065):steel*.29;
  c=paint*(.094+.32*rim+.72*sq(max(0.,-n.y)));
  c+=ivory*.28*axial*exp(-sq((rim-.812)*35.));
  c+=steel*.14*exp(-sq((rim-.15)*17.));
  float clampZ=abs(period(p.z+.093*h.id,3.));
  if(clampZ<.059)c=(.032+.26*sq(rim)+.46*edge(clampZ-.049,.003,pix))*neutral;
  c*=.5+.5*smoothstep(0.,.14,bar);
 }else if(h.mat==duct){
  bool bottom=n.y<0.;
  float u=bottom?h.q.x:h.q.y;
  float v=period(p.z,.976);
  float size=bottom?.408:.185;
  float fold=u/size;
  float ridge=abs(fold)-abs(v)*2.05;
  float gloss=grain(float2(p.z,u)*float2(9.,63.));
  float reflectance=.034+.028*gloss+.039*falloff(fold-.5*v,.37);
  c=neutral*reflectance*(.54+.4*smoothstep(-.05,.05,ridge))*(.48+.52*bright);
  c*=.3+.7*smoothstep(.0,.064,.49-abs(v));
  c+=neutral*.14*edge(abs(v)-.472,.006,pix);
  c+=neutral*.12*edge(abs(fold)-.966,.014,pix/size);
  c*=.35+.65*smoothstep(.0,.22,bar);
 }else if(h.mat==rail||h.mat==hanger){
  float line=abs(h.q.y);
  c=steel*(.046+.051*abs(h.n.x)+.037*grain(p.yz*float2(920,16)));
  c+=edge(line-.058,.002,pix)*.09;
  if(h.mat==rail && h.n.x!=0.)c*=1.-.92*edge(period(p.z,.076),.016,pix)*edge(h.q.y,.028,pix);
  if(h.mat==hanger)c*=.48+1.07*abs(h.n.x)+.6*edge(abs(h.q.y)-.014,.002,pix);
  c*=.37+.63*bright;
 }else if(h.mat==sprinkler){
  c=neutral*.081;
  c+=.32*edge(y-3.249,.006,pix);
  c+=fire*.57*edge(y-3.29,.027,pix);
 }else{
  float2 q=h.mat==slab||n.y!=0.?p.xz:n.x!=0.?p.zy:p.xy;
  float cast=cement(q,pix);
  float along=abs(x-3.83);
  float contact=h.mat==slab?min(abs(z0)-.285,along-.45):min(along-.43,4.22-y);
  if(h.mat==lintel && along<=.45)contact=min(abs(z0)-.36,4.22-y);
  float ao=.21+.79*smoothstep(0.,.36,contact);
  float indirect=.017+.035*falloff(x,2.1)+.013*falloff(x-6.52,2.);
  float scatter=.018*falloff(abs(y-3.25),.55)*bright;
  c=mix(steel,ivory,.39)*(indirect+scatter)*cast*ao;
  c*=.43+.57*smoothstep(0.,.4,abs(x-2.32));
  c+=neutral*.072*edge(y-3.605,.004,pix)*step(.3,abs(n.z));
 }
 return c*intensity;
}
// Share the same pier geometry for primary and floor-reflection rays.
void parkingBay(thread Hit &h,float3 o,float3 d,float3 inv,float z){
  float side=sign(d.x);
  if((side*3.35-o.x)*inv.x<h.t){
   block(h,o,inv,float3(side*3.83,1.65,z),float3(.408,1.65,.408),column);
   if(abs(period(z-9.,18.))<.1 && side<0.)block(h,o,inv,float3(side*3.83,1.013,z-.466),float3(.222,.527,.068),hydrant);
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
    if(side<0 && j>0)continue;
    float r=j==0?.072:.032;
    float2 a=o.xy-float2(side*(1.82+.195*j),3.405+r);
    float A=dot(d.xy,d.xy),B=dot(a,d.xy),det=B*B-A*(dot(a,a)-r*r);
    if(det>0){
     float k=(-B-sqrt(det))/A;
     if(k>0 && k<h.t){h.t=k;h.mat=service;h.id=j;h.n=float3(normalize(a+k*d.xy),0);}
    }
   }
   block(h,o,inv,float3(side*3.83,3.59,35),float3(.45,.43,40),lintel);
   block(h,o,inv,float3(side*9.93,3.61,35),float3(.46,.45,40),lintel);
   block(h,o,inv,float3(side*.095,3.08,35),float3(.015,.066,40),rail);
  }
  block(h,o,inv,float3(-2.435,3.382,35),float3(.408,.185,40),duct);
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
   // Suspended galvanized ventilation duct on the supply side. Unequal
   // hanger spans follow the sprinkler main and the wider return section.
   block(h,o,inv,float3(0,3.386,z+1.04),float3(3.42,.026,.024),service,3.);
   for(int s=-1;s<=1;s+=2){
    float x=s>0?2.13:-2.435;
    float span=s>0?.46:.516;
    float height=s>0?3.362:3.178;
    for(int j=-1;j<=1;j+=2){
     float at=z+j*1.5;
     block(h,o,inv,float3(x,height,at),float3(span,.018,.028),hanger);
     for(int k=-1;k<=1;k+=2){
      block(h,o,inv,float3(x+k*(span-.016),.5*(4.217+height),at),float3(.009,.5*(4.217-height),.009),hanger);
     }
    }
    block(h,o,inv,float3(s*1.53,3.319,z+1.04),float3(.018,.06,.018),sprinkler);
    block(h,o,inv,float3(s*1.53,3.252,z+1.04),float3(.044,.009,.044),sprinkler);
   }
   if(i==3 || i==8 || i==11){
    block(h,o,inv,float3(1.73,2.824,z),float3(.71,.21,.068),guide);
    for(int k=-1;k<=1;k+=2)block(h,o,inv,float3(1.73+k*.61,3.24,z),float3(.009,.21,.009),hanger);
   }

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
 float intensity=.051+.949*lit;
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
 }else if(h.mat==column){
  bool face=abs(h.n.z)>.5;
  float u=face?h.q.x:-h.q.z*sign(p.x);
  float2 uv=float2(u,y);
  bool cabinet=face && p.x<0. && abs(period(p.z-z0-9.,18.))<.1;
  float3 paint=pierPaint(uv,p.z-z0,pix,face,x<6.);
  if(cabinet && y<1.925 && y>.87){
   paint=float3(.071,.103,.141);
   paint*=.16+.84*smoothstep(.21,.35,abs(u)+max(0.,y-1.52));
  }
  float rough=cement(uv+float2(.61,p.z-z0),pix);
  float fleck=grain(uv*float2(18,68));
  float distress=.4*falloff(y,.39)+.22*falloff(abs(u)-.41,.023);
  float coat=mix(1.,.4,smoothstep(.61,.8,fleck)*distress);
  float3 light=steel*.029;
  light+=neutral*(face?.21:.142)*falloff(y-2.25,1.76);
  light+=ivory*.196*falloff(y-2.47,.86)*falloff(x-4.,.97);
  light+=.068*steel*falloff(y-.21,.7);
  float sideBounce=falloff(period(p.z-3.,18.),3.9);
  light*=.67+.36*sideBounce;
  light+=ivory*.142*sideBounce*step(0.,p.x);
  c=paint*mix(1.,rough,y<1.97?.52:1.14)*light*coat;
  c+=neutral*.084*edge(abs(u)-.403,.004,pix)*falloff(y-2.,1.43);
  c*=intensity*(.19+.81*smoothstep(.152,.57,y))*(.16+.84*smoothstep(.0,.568,3.163-y));
 }else if(h.mat==bumper){
  float u=abs(h.q.z);
  float v=abs(h.q.x);
  float3 paint=float3(.039,.04,.044);
  if(h.id==0.){
   if(abs(u-.41)<.099)paint=amber*.95;
   paint*=1.-.87*edge(u-.23,.022,pix);
   paint+=edge(u-.23,.008,pix)*steel*.33;
   paint*=.4+.6*smoothstep(.0,.026,.693-u);
  }else{
   paint=.118*neutral*(.8+.47*stone(p.xz));
  }
  c=paint*intensity*(.17+.18*abs(h.n.y))*(.15+.85*smoothstep(.0,.1,y));
 }else if(h.mat==hydrant){
  float2 q=h.q.xy;
  float rim=max(abs(q.x)/.222,abs(q.y)/.527);
  c=fire*(.037+.09*intensity)*(.31+.69*abs(h.n.z));
  c*=1.-.82*edge(rim-.914,.013,pix);
  c+=ivory*.19*edge(q.x-.157,.009,pix)*edge(q.y,.09,pix);
  c+=fire*(.65*exp(-length(q-float2(0,.375))*17.)+1.4*edge(length(q-float2(0,.375)),.034,pix));
  c+=neutral*.26*edge(q.y-.148,.044,pix)*edge(q.x,.117,pix);
 }else if(h.mat==guide){
  float2 q=h.q.xy;
  float2 g=float2(q.x-.44,q.y);
  float arrow=max(stroke(g,float2(-.16,0),float2(.093,0),.018,pix),
    stroke(float2(g.x,abs(g.y)),float2(.028,.099),float2(.13,0),.02,pix));
  float xx=q.x+.168;
  float E=max(edge(xx+.276,.018,pix)*edge(q.y,.124,pix),
    edge(xx+.215,.075,pix)*edge(period(q.y,.108),.016,pix)*edge(q.y,.124,pix));
  float X=edge(abs(xx+.02)-abs(q.y)*.614,.021,pix)*edge(q.y,.124,pix);
  float I=edge(xx-.121,.017,pix)*edge(q.y,.124,pix);
  float T=max(edge(xx-.261,.017,pix)*edge(q.y,.124,pix),
    edge(xx-.261,.087,pix)*edge(q.y-.106,.017,pix));
  c=steel*.021;
  if(h.n.z!=0.){
   c+=amber*.99*arrow+neutral*.87*max(max(E,X),max(I,T));
   c+=neutral*.119*edge(q.y+.202,.004,pix);
  }
 }else if(h.mat==wall){
  bool endWall=p.z>74.98;
  float u=endWall?p.x:p.z;
  float v=period(u,6.);
  float2 q=float2(u,y);
  float3 plaster=mix(float3(.14,.159,.181),float3(.62,.62,.59),step(1.44,y));
  float spread=falloff(v,2.2)*falloff(y-2.2,1.44)*(.43+.84*seed(float2(round(u/6.),sign(p.x))));
  c=plaster*cement(q,pix)*(.02+.18*spread)*intensity;
  c+=.039*amber*edge(y-1.431,.047,pix)*intensity;
  bool lobby=!endWall && p.x>0 && abs(period(u,18.))<2.6;
  if(lobby){
   float muntin=abs(period(v,1.162));
   c=ivory*(.058+.18*falloff(y-2.12,1.82)+.073*grain(q*float2(7,1)));
   c+=ivory*.69*edge(y-2.72,.023,pix);
   c+=.021*blue*edge(period(v,.138),.037,pix);
   float offset=v+.86*d.z/abs(d.x);
   float door=abs(period(offset,3.3));
   c*=.11+.89*smoothstep(.086,.136,door);
   c*=1.-.82*edge(y-2.237,.06,pix);
   c+=float3(.076,.496,.205)*edge(y-2.267,.052,pix)*edge(v,.204,pix);
   c*=.097+.903*smoothstep(.02,.046,muntin);
   c*=.051+.949*smoothstep(.0,.066,2.87-y);
   c*=1.-.89*edge(y-1.07,.031,pix);
  }else if(!endWall && p.x<0 && abs(v)<1.56 && y<2.76){
   c=steel*intensity*(.012+.027*edge(period(y,.098),.034,pix));
   c*=.32+.68*smoothstep(.0,.18,1.53-abs(v));
  }
  if(endWall){
   // The far service lobby is screened with vertical fins and lit
   // from a pair of recessed strips above the door.
   float back=falloff(u+.7,3.29)*falloff(y-2.38,2.04);
   float fins=edge(period(u,.212),.026,pix);
   c=neutral*(.013+.175*back)*(.54+.58*fins);
   if(abs(u)<1.46 && y<2.57){
    c=ivory*(.056+.117*back)*(.46+.78*grain(q*float2(4.,.7)));
    c*=1.-.83*edge(period(u,.725),.026,pix);
    c*=1.-.81*edge(y-1.1,.023,pix);
   }
   c+=ivory*edge(y-2.584,.034,pix)*edge(u,1.55,pix);
   c+=float3(.13,.6,.31)*edge(y-2.8,.09,pix)*edge(u,.27,pix);
   c+=ivory*edge(abs(u)-2.88,.047,pix)*edge(y-1.751,1.375,pix);
   c+=amber*.52*edge(y-1.25,.19,pix)*edge(abs(u)-2.26,.46,pix)*edge(period(u+abs(y-1.25),.243),.061,pix);
  }
  c*=.2+.8*smoothstep(.0,.59,y);
 }else c=ceilingKit(h,p,z0,pix,intensity);
 float fog=1.-exp(-h.t*.009);
 float3 haze=steel*(.012+.017*lit)+.027*neutral*sq(smoothstep(23.,76.,h.t));
 return mix(c*(h.mat==lamp || h.mat==diffuser?1.:.89),haze,fog);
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
   float2 q=p.xz;
   float aggregate=stone(q*1.83);
   float noise=grain(q*float2(97.,151.));
   float worn=grain(q*float2(1.8,.45))*.36+aggregate*.47+.17*noise;
   float patch=smoothstep(.48,.723,worn);
   float line=max(edge(x-2.912,.052,pix),edge(period(p.z,3.),.054,pix)*step(3.34,x)*step(x,9.47));
   float arrowZ=period(p.z-3.,18.);
   float arrow=max(edge(x,.151,pix)*edge(arrowZ+.48,.87,pix),
     edge(x+arrowZ*.62-.83,.168,pix)*edge(arrowZ-.601,.698,pix));
   float marking=max(arrow,line);
   // Rubber accumulates in two parallel bands and in arcs where vehicles
   // turn into parking bays. Their wear interrupts paint and clear coat.
   float wheel=abs(p.x-.198*sin(p.z*.47)-.197*cos(p.z*.236));
   float radial=length(float2(x-3.87,period(p.z+2.2,12.)));
   float turn=max(falloff(radial-3.1,.123),falloff(radial-4.65,.114))*smoothstep(.7,1.38,x);
   float track=falloff(wheel-.869,.227)*(.73+.24*sin(1.4*p.z))+.67*turn;
   float scars=grain(q*float2(68.,.79));
   float tire=track*(.13+.32*scars+.22*patch);
   float paint=marking*(1.-.57*tire)*(.72+.28*smoothstep(.23,.44,aggregate));
   float3 epoxy=mix(float3(.203,.227,.248),float3(.139,.166,.176),step(3.07,x));
   epoxy=mix(epoxy,float3(.728,.724,.673),paint);
   epoxy=mix(epoxy,amber*.68,edge(x-3.106,.024,pix));
   epoxy*=(1.-tire)*(.54+.7*aggregate+.2*noise+.2*patch);
   float groove=abs(period(p.z+.007*grain(q*2.48),6.));
   epoxy*=1.-.61*edge(groove,.009,pix);
   epoxy+=.036*edge(groove-.016,.004,pix);
   float crack=period(p.z+1.24+.315*grain(q*2.)+.091*grain(q*17.)+.026*noise,12.);
   epoxy*=1.-.23*edge(crack,.005,pix)*smoothstep(.0,1.8,x);
   float lin=circuit(p.z,s);
   float dz=abs(period(p.z-1.,2.));
   float center=falloff(x,2.61)*(.62+.38*falloff(dz,1.06))*(.76+.17*falloff(z0,1.73));
   float sides=falloff(x-6.52,2.91)*falloff(z0,3.07);
   float vary=falloff(period(p.z-3.*sign(p.x),18.),4.76);
   float3 irrigant=mix(steel,ivory,vary);
   float3 irradiance=steel*.029+neutral*.445*center+irrigant*(.284+.275*vary)*sides;
   float ambient=falloff(period(p.z,18.),2.14)*falloff(p.x-11.7,2.37);
   irradiance+=ivory*.251*ambient;
   // Soft shadows cast by the two rows of columns and wheel stops.
   float2 nearPier=abs(float2(x-3.83,z0));
   float contact=length(max(nearPier-.474,0.));
   float occlusion=.075+.925*smoothstep(.0,.77,contact);
   float penumbra=.08+.173*abs(x-3.83);
   float shadow=edge(z0,.435+penumbra,penumbra)*falloff(x-3.83,1.57);
   float base=length(max(abs(float2(x-8.41,abs(z0)-1.5))-float2(.086,.69),0.));
   occlusion*=1.-.57*shadow;
   occlusion*=.12+.88*smoothstep(.0,.42,base);
   float3 c=epoxy*irradiance*(.069+.931*lin)*occlusion;
   c+=ivory*epoxy*.135*falloff(p.z-75.,3.)*falloff(x,4.32);
   // Integrate the reflected scene over a non-uniform roughness lobe.
   // Actual fixtures supply the narrow specular core, with a wider
   // grazing-angle lobe from micro-scuffs in the epoxy.
   float rough=.006+.020*(1.-patch)+.017*tire+.009*paint;
   float3 view=d;
   d.y=-d.y;
   d.xy+=rough*(float2(noise,grain(q*float2(34.,65.)))-.5);
   d.xy+=lens*rough*float2(.59,.844);
   d.y=max(.00001,d.y);
   d=normalize(d);
   float fresnel=.088+.502*powr(1.-abs(view.y),4.);
   float refl=fresnel*(.61+.39*patch)*(.95-.41*paint);
   float2 spec=p.xz+view.xz*2.98/max(.03,-view.y);
   float bloom=.022+rough*5.3/max(.14,-view.y);
   float glints=falloff(spec.x,bloom)*(.31+.69*falloff(period(spec.y-1.,2.),.926));
   glints+=.71*falloff(abs(spec.x)-6.52,bloom)*falloff(period(spec.y-3.,6.),2.25);
   c+=neutral*(.047+.193*patch)*glints*lin*(1.-.52*tire);
   return c+refl*structure(p,d,s,aa)*(.41+.59*occlusion);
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
 if(p.mode==3){
  // Preserve black levels under the dark ceiling while retaining the
  // wide, soft halo around high-luminance strips and reflected light.
  c=max(0.,c-float3(.0028,.0022,.0013));
  c+=glow*.017+bloom*.018;
 }else c+=glow*.023+bloom*.027;
 float2 v=(float2(u)/float2(p.w,p.h)-.5);
 c*=.96-.77*dot(v,v);
 c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);
 c=powr(c,float3(.46));
 out[ix]=uchar4(uchar3(clamp(c*255.+(seed(float2(u))-.5)*2.,0.,255.)),255);
}
