// Everything the graphics card is told. One way of lighting is shared by the room, the figures and the chips that fly about.
export const LAMPS = 12, BONES = 26;
const HEAD = `#version 300 es
precision highp float;precision highp sampler2DShadow;precision highp sampler2DArray;
`;
const LIGHT = `
uniform vec3 uEye,uKey,uKeyC,uSky,uGnd,uDeep;uniform vec4 uLP[${LAMPS}];uniform vec3 uLC[${LAMPS}];uniform int uLN;uniform mat4 uSH;uniform sampler2DShadow uShadow;uniform float uTime,uFloor;
uniform sampler2D uNoise;
// a fixed level of detail: otherwise Windows runs every branch below for every pixel, water and lava included, ten times slower
float vn(vec2 p){return textureLod(uNoise,p/64.,.6).r;}float fbm(vec2 p){return textureLod(uNoise,p/32.,.6).g;}
float shade(vec3 P,vec3 N){vec4 s=uSH*vec4(P+N*.03,1.);vec3 q=s.xyz*.5+.5;if(q.x<.002||q.y<.002||q.x>.998||q.y>.998||q.z>1.)return 1.;q.z-=.0012;float e=1./float(textureSize(uShadow,0).x),a=0.;for(int i=0;i<4;i++)a+=textureLod(uShadow,vec3(q.xy+(vec2(i&1,i>>1)*2.-1.)*e*.85,q.z),0.);return a*.25;}
float ggx(vec3 N,vec3 H,float r){float a=r*r,d=max(dot(N,H),0.);d=d*d*(a*a-1.)+1.;return a*a/(d*d*3.6+1e-4);}
vec3 lit(vec3 P,vec3 N,vec3 V,vec3 a,float r,float metal,float ao,float wrap){
 vec3 f0=mix(vec3(.045),a,metal),dif=a*(1.-metal*.75);float nv=max(dot(N,V),0.);vec3 H=normalize(uKey+V);float nl=max((dot(N,uKey)+wrap)/(1.+wrap),0.),sh=nl>0.?shade(P,N):0.;
 vec3 c=uKeyC*sh*nl*(dif+f0*min(ggx(N,H,r),24.)*(.3+.7*(1.-nv)));
 float up=N.y*.5+.5;vec3 hem=mix(uGnd,uSky,up);vec3 R=reflect(-V,N);float fr=pow(1.-nv,5.);
 c+=(dif*hem+(f0+(1.-r)*fr*.35)*mix(uGnd,uSky*1.6,smoothstep(-.3,.7,R.y))*(1.-r*.55))*ao;
 for(int i=0;i<uLN;i++){vec3 l=uLP[i].xyz-P;float d2=dot(l,l),R2=uLP[i].w*uLP[i].w;if(d2>R2)continue;float d=sqrt(d2);l/=d;float at=1.-d2/R2;at*=at/(1.+d2*2.2);float q=max((dot(N,l)+.25)/1.25,0.);vec3 h=normalize(l+V);c+=uLC[i]*at*q*(dif+f0*min(ggx(N,h,max(r,.25)),14.)*.8)*mix(ao,1.,.35);}
 return c;}
vec3 depths(vec3 c,vec3 P){float k=smoothstep(-.15,-3.4,P.y-uFloor);return mix(c,uDeep,k*k*(3.-2.*k)*.97);}
`;
// ---- figures
export const FIG_V = `${HEAD}layout(location=0)in vec4 p;layout(location=1)in vec4 n;layout(location=2)in vec4 c;layout(location=3)in uvec4 b;uniform mat4 uVP;uniform vec4 uB[${BONES * 3}];
out vec3 P,N,C,O;out float A,G;flat out int M;
void main(){float w=n.w*.5+.5;vec4 q=vec4(p.xyz/2500.,1.);int i=int(b.x)*3,j=int(b.y)*3;vec4 r0=mix(uB[j],uB[i],w),r1=mix(uB[j+1],uB[i+1],w),r2=mix(uB[j+2],uB[i+2],w);P=vec3(dot(r0,q),dot(r1,q),dot(r2,q));N=vec3(dot(r0.xyz,n.xyz),dot(r1.xyz,n.xyz),dot(r2.xyz,n.xyz));C=c.rgb;A=c.a;G=float(b.z)/100.;M=int(p.w);O=q.xyz;gl_Position=uVP*vec4(P,1.);}`;
export const FIG_F = `${HEAD}${LIGHT}in vec3 P,N,C,O;in float A,G;flat in int M;layout(location=0)out vec4 o;uniform vec4 uHit;uniform vec3 uRim;uniform vec4 uState;uniform float uSee,uGone,uDim,uHot;
float bay(vec2 p){ivec2 i=ivec2(p)&3;int m[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);return (float(m[i.y*4+i.x])+.5)/16.;}
void main(){if(uSee<.99&&bay(gl_FragCoord.xy)>uSee)discard;vec3 n=normalize(N),V=normalize(uEye-P);if(!gl_FrontFacing)n=-n;vec3 a=C*C;float r=.82,m=0.,wr=.18,em=0.;
 float g=fbm(O.xy*5.+O.z*3.7),k=vn((O.xy+O.zy)*17.);
 if(M==1){r=.55;wr=.35;}else if(M==2){r=.33+g*.22;m=.85;a*=.75+.5*g;}else if(M==3){r=.6;a*=.8+.35*g;}else if(M==4){float s=vn(vec2(O.x*30.+O.z*30.,O.y*5.));a*=.72+.5*s;r=.78;}else if(M==5){em=1.;}else if(M==6){r=.16;}else if(M==7){a*=.6+.75*g;r=.9;n=normalize(n+(vec3(g,k,fbm(O.zy*6.))-.5)*.5);}else if(M==8){a*=.8+.4*k;wr=.4;r=.9;}else if(M==9){wr=.4;r=.6;a*=.8+.4*k;}else if(M==10){r=.08;}else{a*=.86+.28*k;wr=.25;}
 // wet, frozen, burnt, marked
 if(uState.x>0.){a*=1.-.35*uState.x;r=mix(r,.18,uState.x*.8);}
 if(uState.y>0.){float q=clamp(uState.y*1.3-.3*fbm(O.xy*7.),0.,1.);a=mix(a,vec3(.42,.68,.86),q*.8);r=mix(r,.12,q);m*=1.-q;}
 float lu=dot(a,vec3(.3,.59,.11));a=max(mix(vec3(lu),a,1.22),0.)*(.62-.14*lu);vec3 c=lit(P,n,V,a,r,m,A,wr);float f=pow(1.-max(dot(n,V),0.),2.6);c+=uRim*f*(.35+.65*A)*(.5+.5*n.y);
 if(M==10)c+=a*(.25+f*1.2);c+=C*C*G*uHot*(em>.5?1.6:1.);
 if(uState.z>0.){float q=fbm(O.xy*6.-vec2(0.,uTime*1.6))+fbm(O.zy*6.-vec2(0.,uTime*1.3));c+=vec3(2.6,.75,.12)*smoothstep(.95,1.35,q)*uState.z;}
 c*=uDim;c=mix(c,uHit.rgb,uHit.a);
 if(uGone>0.){float q=fbm(O.xy*4.+O.z*3.)*.75+vn((O.xy+O.z)*22.)*.25,e=uGone*1.15;if(q<e-.0)discard;c+=vec3(3.2,1.1,.3)*smoothstep(.09,0.,q-e);}
 o=vec4(depths(c,P),1.);}`;
export const FIG_DV = `${HEAD}layout(location=0)in vec4 p;layout(location=1)in vec4 n;layout(location=3)in uvec4 b;uniform mat4 uVP;uniform vec4 uB[${BONES * 3}];void main(){float w=n.w*.5+.5;vec4 q=vec4(p.xyz/2500.,1.);int i=int(b.x)*3,j=int(b.y)*3;gl_Position=uVP*vec4(dot(mix(uB[j],uB[i],w),q),dot(mix(uB[j+1],uB[i+1],w),q),dot(mix(uB[j+2],uB[i+2],w),q),1.);}`;
export const DARK_F = `#version 300 es
precision mediump float;void main(){}`;
// A figure standing behind something solid: only its shape, softly
export const FIG_X = `${HEAD}in vec3 P,N,C,O;in float A,G;flat in int M;layout(location=0)out vec4 o;uniform vec3 uEye,uRim;void main(){float f=1.-max(dot(normalize(N),normalize(uEye-P)),0.);o=vec4(C*C*.35+uRim*(.25+f*f),.62);}`;
// ---- the floor: one block per tile, drawn as many times as there are tiles
export const TILE_V = `${HEAD}layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec4 t;layout(location=4)in vec4 i;layout(location=5)in vec4 j;uniform mat4 uVP;out vec3 P,N;out vec3 T;flat out vec4 J;out vec2 L;
void main(){float turn=j.w;vec2 q=p.xz,m=n.xz;if(turn>2.5){q=vec2(-q.y,q.x);m=vec2(-m.y,m.x);}else if(turn>1.5){q=-q;m=-m;}else if(turn>.5){q=vec2(q.y,-q.x);m=vec2(m.y,-m.x);}P=vec3(i.x+q.x,i.y+p.y,i.z+q.y);N=vec3(m.x,n.y,m.y);T=vec3(t.xy,t.z>.5?i.w:4.);if(t.z<.5)T.y+=j.y;J=j;L=q;gl_Position=uVP*vec4(P,1.);}`;
export const TILE_DV = `${HEAD}layout(location=0)in vec3 p;layout(location=4)in vec4 i;uniform mat4 uVP;void main(){gl_Position=uVP*vec4(p+i.xyz,1.);}`;
export const TILE_F = `${HEAD}${LIGHT}in vec3 P,N;in vec3 T;flat in vec4 J;in vec2 L;layout(location=0)out vec4 o;uniform sampler2DArray uTA,uTB;uniform sampler2D uMap;uniform vec2 uSize;uniform vec3 uLiq[4];
vec4 cell(vec2 q){if(q.x<-.5||q.y<-.5||q.x>uSize.x-.5||q.y>uSize.y-.5)return vec4(-9.,0.,0.,0.);vec4 c=texelFetch(uMap,ivec2(q+.5),0);return vec4(c.r*255./16.-8.,floor(c.g*255.+.5),c.b,c.a);}
// how far inside a puddle this spot is: puddles on touching tiles run together with round corners
float pool(vec2 c,vec2 l,float g){float d=.5;for(int a=0;a<4;a++){vec2 e=a==0?vec2(1,0):a==1?vec2(-1,0):a==2?vec2(0,1):vec2(0,-1);if(cell(c+e).y!=g)d=min(d,.5-dot(l,e));}for(int a=0;a<4;a++){vec2 e=vec2(a&1,a>>1)*2.-1.;bool s=cell(c+vec2(e.x,0)).y==g,t=cell(c+vec2(0,e.y)).y==g;vec2 q=.5-l*e;if(!s&&!t){vec2 u=max(.34-q,0.);if(u.x>0.&&u.y>0.)d=min(d,.34-length(u));}else if(s&&t&&cell(c+e).y!=g)d=min(d,length(q)-.0);}return d;}
float wave(vec2 p){return vn(p*5.+uTime*vec2(.7,.5))+vn(p*8.-uTime*vec2(.6,.9))*.6+vn(p*17.+uTime*vec2(1.2,-.8))*.25;}
void main(){vec3 n=normalize(N),V=normalize(uEye-P);vec2 c=floor(P.xz+.5),l=P.xz-c;bool top=n.y>.5&&T.z<3.5;c=top?vec2(J.z,0.):c;c=vec2(mod(J.z,64.),floor(J.z/64.));l=P.xz-c;float g=J.x;
 if(g>11.5&&!top&&P.y<J.y-.03)discard;
 vec4 a=texture(uTA,T),b=texture(uTB,T);vec3 dx=dFdx(P),dy=dFdy(P);vec2 ux=dFdx(T.xy),uy=dFdy(T.xy);vec3 tx=normalize(dx*uy.y-dy*ux.y+1e-6),ty=normalize(-dx*uy.x+dy*ux.x+1e-6);vec2 q=b.xy*2.-1.;vec3 N1=normalize(n+(tx*q.x+ty*q.y)*1.1);
 vec3 al=a.rgb*a.rgb*(top?.72:.6);float r=a.a,m=b.a,ao=b.z;vec3 em=vec3(0.);
 // corners darken where taller ground stands beside
 float h=P.y,oc=1.;if(n.y>.4){for(int i=0;i<8;i++){vec2 e=i<4?(i==0?vec2(1,0):i==1?vec2(-1,0):i==2?vec2(0,1):vec2(0,-1)):vec2(i&1,(i>>1)&1)*2.-1.;float dh=cell(c+e).x-h;if(dh>.05){float d=i<4?.5-dot(l,e):length(.5-l*e)*1.05;oc*=1.-(i<4?.62:.3)*exp(-max(d,0.)*3.4/min(dh,1.2));}}}
 else{vec2 e=round(n.xz);vec4 s=cell(c+e);float base=s.x>-8.5?s.x:-9.;oc=mix(.34,1.,smoothstep(0.,.62,h-base));if(s.x>-8.5&&s.y==2.)oc*=.8;}
 ao*=oc;
 if(top){
 if(g==3.){float e=.06,w=wave(P.xz),wx=wave(P.xz+vec2(e,0.)),wz=wave(P.xz+vec2(0.,e));N1=normalize(vec3((w-wx)*.55,1.,(w-wz)*.55));float d=pool(c,l,3.);float foam=smoothstep(.09,.03,d+.03*sin(uTime*1.8+l.x*9.+l.y*7.))*.55+smoothstep(1.32,1.5,w)*.35;al=mix(uLiq[0]*(.55+.5*fbm(P.xz*3.+N1.xz)),vec3(.6,.75,.78),foam*.55);r=.06+foam*.5;m=0.;em=uLiq[0]*.10;}
 else if(g==7.){vec2 f=P.xz*1.3+vec2(uTime*.05,uTime*.03);float w=fbm(f+.35*vec2(vn(P.xz*3.+uTime*.2),vn(P.zx*3.-uTime*.17))),d=pool(c,l,7.);float cr=smoothstep(.41,.5,w+smoothstep(.14,0.,d)*.2),sp=vn(P.xz*14.+uTime*.3);al=mix(vec3(.02),vec3(.05,.03,.025),sp);r=.9;m=0.;N1=normalize(n+vec3(w-.5,0.,sp-.5)*.5);float hot=(1.-cr);em=mix(vec3(.42,.03,.004),vec3(1.55,.34,.03),smoothstep(.5,.3,w))*hot+vec3(.8,.1,.015)*cr*smoothstep(.62,.5,w+.03*sin(uTime*2.+w*20.));em*=.85+.15*sin(uTime*1.3+w*9.);}
 else if(g==5.){float k=fbm(P.xz*2.2),z=abs(fbm(P.xz*3.4+7.)-.5);float cr=smoothstep(.025,.0,z);float d=pool(c,l,5.);al=mix(vec3(.24,.5,.64),vec3(.72,.88,.95),cr*.8+k*.35+smoothstep(.07,.0,d)*.7);r=.1+cr*.4;m=0.;N1=normalize(n+vec3(k-.5,0.,vn(P.xz*4.)-.5)*.16);em=vec3(.02,.05,.07);}
 else if(g==4.){float d=pool(c,l,4.)-.045-.05*vn(P.xz*5.);float s=smoothstep(.0,.03,d);vec3 film=.5+.5*cos(6.28*(fbm(P.xz*1.7+uTime*.02)*2.2+d*2.+vec3(0.,.33,.67)));al=mix(al,vec3(.012,.008,.007)+film*film*.014,s);r=mix(r,.07,s);m*=1.-s;N1=normalize(mix(N1,n+vec3(smoothstep(.09,.0,d))*vec3(l.x,0.,l.y)*.9,s));}
 else if(g==12.){float d=pool(c,l,12.),k=fbm(P.xz*1.9+3.),z=abs(fbm(P.xz*2.3+1.7)-.5),z2=abs(fbm(P.xz*4.9+5.1)-.5);float cr=max(smoothstep(.022,.004,z),smoothstep(.014,.002,z2)*.6),rim=smoothstep(.11,.0,d+.05*(vn(P.xz*9.)-.5));vec2 w=l-vec2(.06,-.04);float an=atan(w.y,w.x),rr=length(w),star=smoothstep(.05,.0,abs(fract(an*1.114+vn(c*3.1)*2.)-.5)*rr*2.)*smoothstep(.44,.1,rr);cr=max(cr,star*.9);al=mix(vec3(.012,.05,.085)*(.5+k),vec3(.80,.93,1.),clamp(cr*.85+rim*.75,0.,1.));r=.07+cr*.4+rim*.5;m=0.;N1=normalize(n+vec3(k-.5,0.,vn(P.xz*4.)-.5)*.14);em=vec3(.004,.02,.034)+vec3(.05,.12,.16)*cr;}
 else if(g==13.){float u=l.x*4.+2.,b=floor(u),f=fract(u),id=vn(vec2(b*3.7+c.x*5.3,c.y*7.1));float gap=smoothstep(.0,.07,f)*smoothstep(1.,.93,f),gr=vn(vec2(P.x*30.+b*9.,P.z*3.))*.6+fbm(P.xz*vec2(9.,2.))*.5;vec2 q=vec2(f-.5,abs(l.y)-.38);float nail=smoothstep(.07,.045,length(q*vec2(.25,1.)));al=vec3(.34,.19,.085)*(.45+.55*id+.35*gr)*mix(.06,1.,gap);al=mix(al,vec3(.1,.09,.09),nail);r=.72;m=0.;N1=normalize(n+vec3((f-.5)*.3,0.,(gr-.5)*.2));}
 else if(g>=8.){vec2 dir=g==8.?vec2(1,0):g==9.?vec2(0,1):g==10.?vec2(-1,0):vec2(0,-1);float u=dot(l,dir),v=dot(l,vec2(-dir.y,dir.x)),s=fract(u*5.-uTime*.9*5./3.),rail=smoothstep(.40,.42,abs(v));float gr=smoothstep(.0,.12,s)*smoothstep(1.,.88,s);al=mix(vec3(.045,.038,.036)*(.35+.65*gr),vec3(.30,.2,.1),rail);r=mix(.62,.35,rail);m=mix(.3,.9,rail);float ch=fract(u*1.5-abs(v)*1.1-uTime*.9*.5+.25);float cv=smoothstep(.34,.38,ch)*smoothstep(.62,.58,ch)*smoothstep(.36,.32,abs(v));al=mix(al,vec3(.75,.42,.1),cv*.8);em=vec3(1.,.5,.1)*cv*.34;N1=normalize(n+vec3(dir.x,0.,dir.y)*(gr-.5)*.35*(1.-rail));}
 else if(g==6.){float k=fbm(P.xz*3.);al=mix(al,vec3(.05,.07,.025)*(.6+k),smoothstep(.42,-.02,length(l)-.12+k*.16)*.85);}
 if(J.y<-90.)al*=1.;
 // scorch marks and glowing cracks under a fire
 float fi=cell(c).z;if(fi>0.&&g!=3.&&g!=7.){float k=fbm(P.xz*3.3),d=length(l);al*=mix(1.,.22,smoothstep(.62,.2,d+k*.2-.1));em+=vec3(2.4,.6,.09)*smoothstep(.05,.0,abs(fbm(P.xz*2.6+3.)-.5))*smoothstep(.55,.1,d)*(.7+.3*sin(uTime*6.+k*20.));}
 }
 vec3 k=lit(P,N1,V,al,r,m,ao,0.)+em;o=vec4(depths(k,P),1.);}`;
// ---- walls, wheels, pipes and everything else that is part of the place
export const ENV_V = `${HEAD}layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec3 t;layout(location=3)in vec4 c;uniform mat4 uVP;uniform vec4 uB[3];out vec3 P,N,T;out vec4 C;void main(){vec4 q=vec4(p,1.);P=vec3(dot(uB[0],q),dot(uB[1],q),dot(uB[2],q));N=vec3(dot(uB[0].xyz,n),dot(uB[1].xyz,n),dot(uB[2].xyz,n));T=t;C=c;gl_Position=uVP*vec4(P,1.);}`;
export const ENV_F = `${HEAD}${LIGHT}in vec3 P,N,T;in vec4 C;layout(location=0)out vec4 o;uniform sampler2DArray uTA,uTB;uniform vec4 uHaze;uniform float uGlowK;
void main(){vec3 n=normalize(N),V=normalize(uEye-P);if(!gl_FrontFacing)n=-n;vec3 al=C.rgb*C.rgb,c;float r=.8,m=0.,ao=1.;if(T.z>=0.){vec4 a=texture(uTA,T),b=texture(uTB,T);vec3 dx=dFdx(P),dy=dFdy(P);vec2 ux=dFdx(T.xy),uy=dFdy(T.xy);vec3 tx=normalize(dx*uy.y-dy*ux.y+1e-6),ty=normalize(-dx*uy.x+dy*ux.x+1e-6);vec2 q=b.xy*2.-1.;n=normalize(n+(tx*q.x+ty*q.y)*1.2);al*=a.rgb*a.rgb*1.7;r=a.a;m=b.a;ao=b.z;}else if(T.z<-1.5){m=.8;r=.4;al*=.7+.6*fbm(P.xy*2.+P.z);}
 if(C.a>.5)c=al*C.a*2.4*uGlowK*(.75+.35*fbm(P.xy*1.6+vec2(P.z,-uTime*.5))+.1*sin(uTime*5.+P.x*3.));else c=lit(P,n,V,al,r,m,ao,.1);
 float d=length(uEye-P);c=mix(c,uHaze.rgb,clamp((d-uHaze.w)*.115,0.,.9)*(C.a>.5?.35:1.));c*=mix(1.,.22,smoothstep(1.6,5.6,P.y));o=vec4(depths(c,P),1.);}`;
export const ENV_DV = `${HEAD}layout(location=0)in vec3 p;uniform mat4 uVP;uniform vec4 uB[3];void main(){vec4 q=vec4(p,1.);gl_Position=uVP*vec4(dot(uB[0],q),dot(uB[1],q),dot(uB[2],q),1.);}`;
// ---- marks on the floor: where one can go, what is coming
export const MARK_V = `${HEAD}layout(location=0)in vec2 p;layout(location=1)in vec4 a;layout(location=2)in vec4 c;layout(location=3)in vec4 s;uniform mat4 uVP;out vec2 L;flat out vec4 C,S;void main(){L=p*1.1;C=c;S=s;gl_Position=uVP*vec4(a.x+p.x*a.w*1.1,a.y,a.z+p.y*a.w*1.1,1.);}`;
export const MARK_F = `${HEAD}in vec2 L;flat in vec4 C,S;layout(location=0)out vec4 o;uniform float uTime,uFade;
void main(){float k=S.y;vec2 q=abs(L);float a=0.;
 if(S.x<.5||S.x>5.5){vec2 e=q-(k-.09);float d=length(max(e,0.))+min(max(e.x,e.y),0.)-.09;float w=max(fwidth(d),.004);float ed=1.-smoothstep(S.w,S.w+w,abs(d+S.w));float gl=exp(-abs(d)*16.)*.35*step(d,.3);a=max(ed*C.a,max(d<0.?S.z:0.,d<0.?gl*C.a:0.));if(S.x>5.5)a*=.6+.4*step(.0,sin((L.x+L.y)*36.));}
 else if(S.x<1.5){vec2 e=q-(k-.09);float d=length(max(e,0.))+min(max(e.x,e.y),0.)-.09;float t=q.x>q.y?L.y:L.x;a=(1.-smoothstep(S.w,S.w+.012,abs(d+S.w)))*step(.0,sin(t*28.))*C.a+(d<0.?S.z:0.);}
 else if(S.x<2.5){float d=length(L);a=exp(-d*d*S.w)*C.a;o=vec4(0.,0.,0.,a*uFade);return;}
 else if(S.x<3.5){float d=length(L),w=fwidth(d);float ed=1.-smoothstep(S.w,S.w+w,abs(d-k));a=ed*C.a+smoothstep(k,k*.55,d)*0.+(d<k?S.z*smoothstep(.0,k,d):0.);}
 else{float d=length(L);a=(1.-smoothstep(S.w,S.w+.03,abs(d-k)))*C.a;}
 if(a<.004)discard;o=vec4(C.rgb*C.rgb*a*uFade*1.5,a*uFade);}`;
// ---- sparks, dust, flame
export const PART_V = `${HEAD}layout(location=0)in vec2 p;layout(location=1)in vec4 a;layout(location=2)in vec4 c;layout(location=3)in vec4 s;uniform mat4 uVP;uniform vec3 uRight,uUp;out vec2 L;out vec4 C;flat out vec4 S;void main(){vec3 r=uRight,u=uUp;vec2 q=p;if(s.x==2.){vec2 d=normalize(s.zw+1e-5);vec3 al=r*d.x+u*d.y,ac=-r*d.y+u*d.x;r=al*max(1.,length(s.zw));u=ac*.42;}else if(s.x!=3.){float k=s.z,cs=cos(k),sn=sin(k);q=vec2(p.x*cs-p.y*sn,p.x*sn+p.y*cs);}else{q.y+=.82;}vec3 w=a.xyz+(r*q.x+u*q.y*(s.x==3.?1.55:1.))*a.w;L=p;C=c;S=s;gl_Position=uVP*vec4(w,1.);}`;
export const PART_F = `${HEAD}in vec2 L;in vec4 C;flat in vec4 S;layout(location=0)out vec4 o;uniform sampler2D uNoise;uniform float uTime;
void main(){float d=length(L),a;vec3 c=C.rgb;if(S.x<.5){a=pow(max(1.-d,0.),2.)*C.a;o=vec4(c*a,0.);}
 else if(S.x<1.5){float n=texture(uNoise,L*.035+S.w).g;a=smoothstep(1.,.25,d+(n-.5)*.9)*C.a;o=vec4(c*a,a);}
 else if(S.x<2.5){a=smoothstep(1.,.0,abs(L.y))*smoothstep(1.,.2,abs(L.x))*C.a;o=vec4(c*a,0.);}
 else if(S.x<3.5){vec2 q=L*.5+.5;float t=uTime*1.25+S.w*7.,n=texture(uNoise,vec2(q.x*.055+S.w,q.y*.05-t*.075)).g,m=texture(uNoise,vec2(q.x*.11-S.w,q.y*.09-t*.14)).g;float x=(q.x-.5)*2.+(n-.5)*1.5*q.y;float w=mix(.86,.16,pow(q.y,.8));float f=smoothstep(w,w*.15,abs(x))*smoothstep(.0,.13,q.y)*smoothstep(1.,.35,q.y+(m-.45)*.95);float h=f*(1.25-q.y*.7);vec3 k=mix(vec3(1.7,.2,.03),vec3(3.4,1.05,.13),smoothstep(.2,.8,h));k=mix(k,vec3(4.2,2.5,.7),smoothstep(.8,1.2,h));k=mix(k,k*c,S.z);o=vec4(k*f*C.a,f*C.a*.55);}
 else{a=smoothstep(1.,.86,d)*smoothstep(.55,.95,d)*C.a;o=vec4(c*a,a*.1);}}`;
export const CHIP_V = `${HEAD}layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec4 a;layout(location=3)in vec4 c;layout(location=4)in vec4 r;uniform mat4 uVP;out vec3 P,N;out vec4 C;vec3 rot(vec3 v){return v+2.*cross(r.xyz,cross(r.xyz,v)+r.w*v);}void main(){P=a.xyz+rot(p*a.w);N=rot(n);C=c;gl_Position=uVP*vec4(P,1.);}`;
export const CHIP_F = `${HEAD}${LIGHT}in vec3 P,N;in vec4 C;layout(location=0)out vec4 o;void main(){vec3 a=C.rgb*C.rgb;o=vec4(depths(lit(P,normalize(N),normalize(uEye-P),a,.7,0.,1.,.2)+a*C.a*4.,P),1.);}`;
// light hanging in dusty air
export const HAZE_V = `${HEAD}layout(location=0)in vec3 p;layout(location=1)in vec4 c;layout(location=2)in vec2 t;uniform mat4 uVP;out vec4 C;out vec2 T;out vec3 P;void main(){C=c;T=t;P=p;gl_Position=uVP*vec4(p,1.);}`;
export const HAZE_F = `${HEAD}in vec4 C;in vec2 T;in vec3 P;layout(location=0)out vec4 o;uniform sampler2D uNoise;uniform float uTime;void main(){float e=smoothstep(0.,.3,T.x)*smoothstep(1.,.7,T.x)*smoothstep(1.,.25,T.y)*smoothstep(0.,.08,T.y);float n=.65+.7*texture(uNoise,vec2(T.x*.03+uTime*.0011,T.y*.012-uTime*.0007)).g;o=vec4(C.rgb*C.rgb*e*n*C.a,0.);}`;
export const FULL_V = `#version 300 es
precision highp float;out vec2 u;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);u=p*.5+.5;gl_Position=vec4(p,1.,1.);}`;
export const POST_F = `${HEAD}in vec2 u;layout(location=0)out vec4 o;uniform sampler2D uA,uB,uC;uniform vec2 uD;uniform float uMode,uTime,uExp,uVig;uniform vec3 uGrade;
vec3 tone(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){if(uMode<.5){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec3 q=min(texture(uA,u+uD*(vec2(i&1,i>>1)*2.-1.)).rgb,vec3(9.));float l=max(q.r,max(q.g,q.b));c+=q*max(l-uExp,0.)/max(l,1e-3);}o=vec4(c*.25,1.);return;}
if(uMode<1.5){vec3 c=texture(uA,u).rgb*.227;float w[4]=float[4](.194,.121,.054,.016);for(int i=0;i<4;i++){vec2 d=uD*(float(i)*1.5+1.4);c+=(texture(uA,u+d).rgb+texture(uA,u-d).rgb)*w[i];}o=vec4(c,1.);return;}
vec3 c=texture(uA,u).rgb+texture(uB,u).rgb*.42+texture(uC,u).rgb*.36;c=tone(c*uExp);c=pow(c,vec3(1./2.2));vec2 q=(u-.5)*vec2(1.05,1.15);c*=1.-uVig*smoothstep(.12,.85,dot(q,q)*1.9);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.12);c=mix(c*c*(3.-2.*c),c,.62);c+=uGrade*(1.-l)*.035;c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.2))+uTime)*43758.5)-.5)*.012;o=vec4(c,1.);}`;
