// Live 3D scene for the keelson concept: ship model, sea, sky, sun, cranes and cargo.
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
const cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,v)=>{v=cl((v-a)/(b-a));return v*v*(3-2*v)};
export const CARGO=['feeder','charter','breakbulk','project','heavy','bulk'];
const SUN=new T.Vector3(.66,.60,-.52).normalize(); // sun off the bow: it rakes along the side, so plating, rails and boxes throw shadows

export async function makeSea(canvas,{still=false,onPart=()=>{}}={}){
const small=Math.min(innerWidth,innerHeight)<600,R=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=.98;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;
const aniso=Math.min(8,R.capabilities.getMaxAnisotropy()),scene=new T.Scene(),cam=new T.PerspectiveCamera(24,1,2,6000);

// ---------- files ----------
const bmp=u=>fetch(u).then(r=>r.blob()).then(b=>createImageBitmap(b,{colorSpaceConversion:'none',premultiplyAlpha:'none'})).then(i=>{onPart();return i});
const names=['hull','hull_n','cont','cont_n','grunge','wood','grain','sea','foam','sky'];
const [buf,...im]=await Promise.all([fetch('m/ship.json').then(r=>r.json()).then(j=>new Response(new Blob([Uint8Array.from(atob(j.deflate),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()).then(b=>{onPart();return b}),...names.map(n=>bmp('t/'+n+'.webp'))]);
const X={};names.forEach((n,i)=>{const t=X[n]=new T.Texture(im[i]);t.flipY=false;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=aniso;t.colorSpace=/^(hull|wood|grain)$/.test(n)?T.SRGBColorSpace:T.NoColorSpace;t.needsUpdate=true});
X.sky.wrapT=T.ClampToEdgeWrapping;

// ---------- light: the sky is the ambient light, the sun is a real light with shadows ----------
{const c=document.createElement('canvas');c.width=512;c.height=128;const x=c.getContext('2d');x.drawImage(im[9],0,0,512,128);const p=x.getImageData(0,0,512,128).data,d=new Float32Array(512*256*4);
 for(let y=0;y<256;y++)for(let i=0;i<512;i++){const o=((255-y)*512+i)*4;if(y<128){const q=(y*512+i)*4;for(let k=0;k<3;k++)d[o+k]=(p[q+k]/255)**2*6}else{d[o]=.020;d[o+1]=.050;d[o+2]=.085}d[o+3]=1}
 const e=new T.DataTexture(d,512,256,T.RGBAFormat,T.FloatType);e.mapping=T.EquirectangularReflectionMapping;e.magFilter=e.minFilter=T.LinearFilter;e.needsUpdate=true;
 const g=new T.PMREMGenerator(R);scene.environment=g.fromEquirectangular(e).texture;scene.environmentIntensity=1.05;g.dispose();e.dispose()}
const sun=new T.DirectionalLight(0xffdcae,6.2);sun.position.copy(SUN).multiplyScalar(160);sun.castShadow=true;const sm=small?2048:4096;sun.shadow.mapSize.set(sm,sm);
Object.assign(sun.shadow.camera,{left:-82,right:82,top:50,bottom:-50,near:40,far:290});sun.shadow.bias=-.0004;sun.shadow.normalBias=.12;scene.add(sun,sun.target);

// ---------- materials ----------
const U={t:{value:0},grunge:{value:X.grunge},sea:{value:X.sea}};
// each part swells by a few millimetres according to its paint, so parts that share a face never share a depth
function skin(m,kind,k){ // vertex colour holds paint and roughness, normal.w holds baked shade, position.w the loading order
 m.onBeforeCompile=s=>{s.uniforms.grunge=U.grunge;s.uniforms.uK=k;if(kind==='hull'){s.uniforms.sea=U.sea;s.uniforms.wt=U.t}if(kind==='cont')s.uniforms.info={value:X.cont};
  s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
attribute vec4 pos4;attribute vec4 nor4;attribute vec4 col4;attribute vec2 uv2x;uniform float uK;varying vec3 vP;varying vec3 vNo;varying vec4 vC;varying float vA;varying float vK;varying vec2 vU;`)
  .replace('#include <beginnormal_vertex>','vec3 objectNormal=normalize(nor4.xyz);\n#ifdef USE_TANGENT\nvec3 objectTangent=vec3(tangent.xyz);\n#endif')
  .replace('#include <begin_vertex>',`vec3 transformed=pos4.xyz*80.;vP=transformed;vNo=objectNormal;vC=col4;vA=nor4.w;vU=uv2x;
${kind==='cont'?'':'transformed+=objectNormal*dot(col4.rgb,vec3(.011,.019,.007));'}
vK=clamp((uK*1.75-pos4.w)/.75,0.,1.);{float e=1.-pow(1.-vK,3.);transformed.y+=(1.-e)*15.;}`);
  const noise='float dz=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));';
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
uniform sampler2D grunge;uniform float uK;${kind==='cont'?'uniform sampler2D info;':kind==='hull'?'uniform sampler2D sea;uniform float wt;':''}varying vec3 vP;varying vec3 vNo;varying vec4 vC;varying float vA;varying float vK;varying vec2 vU;float gR;float gO;`)
  .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
if(vK<1.){${noise}if(smoothstep(.02,.55,vK)<=dz)discard;}gO=clamp(.12+vA*1.02,0.,1.);`)
  .replace('#include <map_fragment>',kind==='hull'?`#include <map_fragment>
{vec4 g=texture2D(grunge,vP.xy*.045);gR=.36+.26*g.b;vec3 c=diffuseColor.rgb;c=mix(vec3(dot(c,vec3(.25,.65,.10))),c,.86);c*=.90+.18*g.b;float wet=smoothstep(2.1,.5,vP.y+.5*g.g);c*=1.-.35*wet;gR=mix(gR,.16,wet);vec2 q=vec2(vP.x+vP.y*.35,vP.y*2.2);float k1=texture2D(sea,q/21.+vec2(wt*.030,wt*.021)).b,k2=texture2D(sea,q.yx/17.-vec2(wt*.026,-wt*.017)).b;float ca=smoothstep(.10,.0,abs(k1-.5))*smoothstep(.12,.0,abs(k2-.5));c*=1.+1.1*ca*smoothstep(5.2,.6,vP.y);diffuseColor.rgb=c;}`:kind==='grain'?`#include <map_fragment>
gR=.95;`:kind==='wood'?`#include <map_fragment>
diffuseColor.rgb*=vC.rgb*vC.rgb*1.15;gR=.8;`:kind==='glass'?`diffuseColor.rgb=vec3(.012,.020,.026);gR=.07;`:`
{vec3 c=vC.rgb*vC.rgb;vec3 n=abs(normalize(vNo));vec3 g=n.y>.6?texture2D(grunge,vP.xz*.11).rgb:n.x>n.z?texture2D(grunge,vP.zy*.085).rgb:texture2D(grunge,vP.xy*.085).rgb;
float up=smoothstep(.5,.9,vNo.y);${kind==='cont'?`vec3 q=texture2D(info,vU).rgb;c=mix(c,dot(c,vec3(.3,.6,.1))>.42?vec3(0.0029,0.0303,0.0399):vec3(.80,.79,.75),smoothstep(.2,.8,q.r));
float rn=texture2D(grunge,vec2((n.x>n.z?vP.z:vP.x)*.17,vP.y*.02)).b;c*=(1.-.46*q.g)*(.78+.34*rn);c*=mix(.62,1.,smoothstep(.10,.8,vA));c=mix(c,vec3(.20,.095,.045),smoothstep(.62,.95,q.g)*.85);c*=.86+.22*g.b;gR=clamp(q.b+.05,.3,.95);`:`
float rn=texture2D(grunge,vec2((n.x>n.z?vP.z:vP.x)*.21,vP.y*.018)).b;c*=(.80+.30*g.b)*mix(1.,.82+.32*rn,1.-up);c*=mix(.62,1.,smoothstep(.10,.75,vA));c=mix(c,vec3(.23,.115,.06),smoothstep(.60,1.,g.r)*.34*(1.-up));c=mix(c,vec3(.21,.11,.065),smoothstep(.72,.98,g.g)*.30*up);gR=clamp(vC.a+(g.b-.5)*.24,.2,.95);`}
c=mix(vec3(dot(c,vec3(.25,.65,.10))),c,.84)*.92;diffuseColor.rgb=c;}`)
  .replace('#include <roughnessmap_fragment>','float roughnessFactor=gR;')
  .replace('#include <aomap_fragment>',`{float ao=gO;reflectedLight.indirectDiffuse*=ao;reflectedLight.indirectSpecular*=mix(ao*ao,ao,.4);reflectedLight.directDiffuse*=mix(.72,1.,smoothstep(.0,.45,ao));}`);
 };m.customProgramCacheKey=()=>kind;return m}
const depth=k=>{const m=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});m.onBeforeCompile=s=>{s.uniforms.uK=k;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 pos4;uniform float uK;varying float vK;').replace('#include <begin_vertex>','vec3 transformed=pos4.xyz*80.;vK=clamp((uK*1.75-pos4.w)/.75,0.,1.);{float e=1.-pow(1.-vK,3.);transformed.y+=(1.-e)*15.;}');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vK;').replace('#include <clipping_planes_fragment>','if(vK<.35)discard;')};return m};
const mk={paint:()=>new T.MeshStandardMaterial({metalness:.02}),hull:()=>new T.MeshStandardMaterial({map:X.hull,normalMap:X.hull_n,normalScale:new T.Vector2(.55,.55),metalness:.02}),glass:()=>new T.MeshStandardMaterial({metalness:0,envMapIntensity:1.6}),
 cont:()=>new T.MeshStandardMaterial({normalMap:X.cont_n,normalScale:new T.Vector2(1,1),metalness:.02}),wood:()=>new T.MeshStandardMaterial({map:X.wood}),grain:()=>new T.MeshStandardMaterial({map:X.grain})};

// ---------- model ----------
// the ship's paint: every colour of the model is matched to the livery and keeps its own shade
const LIVERY=[[23, 66, 143, 214, 67, 28], [15, 42, 92, 23, 71, 79], [222, 223, 218, 230, 230, 223], [219, 167, 34, 228, 229, 223], [224, 177, 31, 223, 225, 219], [106, 60, 48, 47, 85, 82], [143, 47, 36, 32, 39, 43], [110, 34, 48, 23, 71, 79], [168, 86, 42, 201, 191, 168], [77, 106, 85, 107, 154, 152], [79, 127, 174, 143, 183, 184], [141, 59, 43, 214, 67, 28], [44, 107, 116, 23, 71, 79], [226, 87, 28, 226, 87, 28], [163, 171, 175, 169, 177, 177], [18, 44, 94, 214, 67, 28], [111, 42, 34, 32, 39, 43]].map(v=>v.map(c=>Math.sqrt((c/255)**2.2)*255));
function livery(a){const seen=new Map();for(let i=0;i<a.length;i+=4){const key=a[i]<<16|a[i+1]<<8|a[i+2];let o=seen.get(key);if(!o){let best=0,bd=1e9;const l=Math.max(1,Math.hypot(a[i],a[i+1],a[i+2]));for(const v of LIVERY){const m=Math.hypot(v[0],v[1],v[2]),k=l/m;let d=0;for(let j=0;j<3;j++)d+=(a[i+j]/l-v[j]/m)**2;d=Math.sqrt(d)*260+Math.abs(l-m)*.35;if(d<bd){bd=d;best=[v,k]}}
 o=bd<34?best[0].slice(3).map(c=>Math.min(255,c*Math.min(1.14,Math.max(.8,best[1])))):[a[i],a[i+1],a[i+2]];seen.set(key,o)}a[i]=o[0];a[i+1]=o[1];a[i+2]=o[2]}}
const groups={},K={},dv=new DataView(buf),hl=dv.getUint32(0,true),head=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,hl))),at=4+hl;
for(const e of head){const k=K[e.g]||(K[e.g]={value:1}),g=new T.BufferGeometry(),A=(C,o,n,s)=>new T.BufferAttribute(new C(buf,at+o,e.n*n),n,true);
 g.setAttribute('pos4',A(Int16Array,e.p,4));g.setAttribute('nor4',A(Int8Array,e.nr,4));g.setAttribute('col4',A(Uint8Array,e.c,4));livery(g.attributes.col4.array);g.setIndex(new T.BufferAttribute(new(e.w===2?Uint16Array:Uint32Array)(buf,at+e.i,e.t),1));
 const p=new Float32Array(e.n*3),q=new Int16Array(buf,at+e.p,e.n*4);for(let i=0;i<e.n;i++)for(let j=0;j<3;j++)p[i*3+j]=q[i*4+j]/32767*80;g.setAttribute('position',new T.BufferAttribute(p,3));
 if(e.uv>=0){const u=new Float32Array(e.n*2),w=new Uint16Array(buf,at+e.uv,e.n*2);for(let i=0;i<e.n*2;i++)u[i]=e.lo[i%2]+w[i]/65535*e.sc[i%2];g.setAttribute('uv',new T.BufferAttribute(u,2));g.setAttribute('uv2x',g.attributes.uv)}else g.setAttribute('uv2x',new T.BufferAttribute(new Float32Array(e.n*2),2));
 g.computeBoundingSphere();const m=new T.Mesh(g,skin(mk[e.m](),e.m,k));m.customDepthMaterial=depth(k);m.userData.kind=e.m;m.castShadow=m.receiveShadow=true;m.frustumCulled=false;(groups[e.g]||(groups[e.g]=new T.Group())).add(m)}
const ship=new T.Group();scene.add(ship);['ship','covers','feeder','breakbulk','project','heavy','bulk'].forEach(n=>ship.add(groups[n]));
const rope=new T.MeshStandardMaterial({color:0x14171a,roughness:.7}),rg=new T.CylinderGeometry(1,1,1,6);const line=()=>{const m=new T.Mesh(rg,rope);m.castShadow=true;ship.add(m);return m};
const V=()=>new T.Vector3(),va=V(),vb=V(),up=new T.Vector3(0,1,0);
const span=(m,a,b,r)=>{va.subVectors(b,a);const L=va.length();m.position.addVectors(a,b).multiplyScalar(.5);m.scale.set(r,Math.max(L,.01),r);m.quaternion.setFromUnitVectors(up,va.normalize())};
const JL=29,cranes=[[28,8.95],[-15.4,8.95]].map(([x,z],i)=>{const turn=new T.Group();turn.position.set(x,20.2,z);const h=groups.chouse.clone(),luff=new T.Group();luff.position.set(1.5,1.2,0);luff.add(groups.cjib.clone());turn.add(h,luff);ship.add(turn);
 const hook=groups.hook.clone(),grab=groups.grab.clone();ship.add(hook,grab);return{turn,luff,hook,grab,x,z,l:[0,1,2,3,4,5].map(line),yaw:0,el:.06,drop:3.2,tip:V(),top:V(),v:V()}});
[groups.chouse,groups.cjib,groups.hook,groups.grab].forEach(g=>g.removeFromParent());
const slings=[0,1,2,3].map(line);
const reach=(c,tx,tz,drop)=>{const dx=tx-c.x,dz=tz-c.z,d=Math.hypot(dx,dz)-1.5;return[Math.atan2(-dz,dx),Math.acos(cl(d/JL,-1,1)),drop]};
const STOW=[[0,.055,3.0],[0,.035,3.0]],POSE=STOW.length&&CARGO.map(n=>n==='heavy'?cranes.map((c,i)=>{const p=reach(c,i?-14:12,-.9,0);p[2]=20.2+1.2+Math.sin(p[1])*JL-23.6;return p}):n==='bulk'?[reach(cranes[0],38,-1.5,13.5),reach(cranes[1],5.5,-2.6,15)]:STOW);

// ---------- sky ----------
const skyF=`vec3 skyAt(vec3 d,float lod){vec2 u=vec2(atan(d.z,d.x)*.15915494+.5+.0,acos(clamp(d.y,-1.,1.))*.63661977);u.y=min(u.y,.985);vec3 c=textureLod(sky,vec2(u.x+skyR,u.y),lod).rgb;c*=c*6.;return c*mix(vec3(.98,.97,1.),vec3(.80,.95,1.14),smoothstep(.0,.35,d.y));}`;
X.sky.generateMipmaps=true;X.sky.minFilter=T.LinearMipmapLinearFilter;
const sunAz=Math.atan2(SUN.z,SUN.x)/(2*Math.PI)+.5,skyR=215.86/360-sunAz; // turn the photo so its sun sits where ours is
const S={sky:{value:X.sky},skyR:{value:skyR},sunD:{value:SUN},flat_:{value:0}}; // flat_: 0 real sea, 1 plain white sky over a navy band
const dome=new T.Mesh(new T.SphereGeometry(5000,48,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:S,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform sampler2D sky;uniform float skyR,flat_;uniform vec3 sunD;varying vec3 d;${skyF}
void main(){vec3 v=normalize(d);vec3 c=skyAt(vec3(v.x,max(v.y,.0),v.z),3.2);c+=vec3(1.,.8,.55)*pow(max(dot(v,sunD),0.),900.)*18.;gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(vec3(1.),vec3(.84,.89,.94),smoothstep(.02,.30,v.y)),flat_);
gl_FragColor.rgb+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;}`}));dome.renderOrder=-10;scene.add(dome);

// ---------- sea ----------
const WU=T.UniformsUtils.merge([T.UniformsLib.lights,{t:{value:0},head:{value:0},off:{value:new T.Vector2()},calm:{value:1},ds:{value:1}}]);Object.assign(WU,{sea:{value:X.sea},foam:{value:X.foam},...S});
const NX=small?230:380,NZ=small?170:280,wg=new T.BufferGeometry();
{const p=new Float32Array((NX+1)*(NZ+1)*3),ix=[],f=(q,a,b)=>{const s=Math.sign(q),v=Math.abs(q);return s*(a*v+b*v**7)};
 for(let j=0;j<=NZ;j++)for(let i=0;i<=NX;i++){const o=(j*(NX+1)+i)*3;p[o]=f(i/NX*2-1,150,5200);p[o+2]=f(j/NZ*2-1,95,5200)}
 for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const a=j*(NX+1)+i;ix.push(a,a+NX+1,a+1,a+1,a+NX+1,a+NX+2)}wg.setAttribute('position',new T.BufferAttribute(p,3));wg.setIndex(ix)}
const shipF=`
float hw(float x){float u=(x+61.)/124.;if(u<=0.||u>=1.)return 0.;if(u<.5)return min(10.5,10.5*(.12+.88*pow(min(u/.24,1.),.6)));float w=clamp((u-.62)/.38,0.,1.);return 10.5*(1.-pow(w,1.75));}
vec2 toShip(vec2 p){float c=cos(head),s=sin(head);return vec2(p.x*c-p.y*s,p.x*s+p.y*c);}
float bow(vec2 q){float a=62.-q.x;if(a<-3.)return 0.;float c=1.2+.30*max(a,0.)+hw(q.x)*.55;c=max(c,hw(q.x)+.9);float d=(abs(q.y)-c)/(1.1+.045*max(a,0.));return exp(-d*d)*smoothstep(-3.,3.,a)*exp(-max(a,0.)*.020);}`;
const water=new T.Mesh(wg,new T.ShaderMaterial({lights:true,uniforms:WU,
vertexShader:`#include <common>
#include <shadowmap_pars_vertex>
uniform float t,head,calm;uniform vec2 off;varying vec3 W;varying vec3 G;varying float hB;${shipF}
void wave(vec2 p,vec2 d,float L,float a,float ph,inout float h,inout vec2 g){float k=6.2831853/L,w=sqrt(9.81*k),f=dot(d,p)*k-w*t*.8+ph;h+=a*sin(f);g+=d*k*a*cos(f);}
void main(){vec3 transformed=position;vec2 p=(modelMatrix*vec4(position,1.)).xz,q=p+off;float h=0.;vec2 g=vec2(0.);
wave(q,normalize(vec2(.9,.42)),74.,.55,0.,h,g);wave(q,normalize(vec2(.6,.8)),46.,.34,1.3,h,g);wave(q,normalize(vec2(1.,-.18)),31.,.22,4.1,h,g);wave(q,normalize(vec2(.25,1.)),21.,.13,2.2,h,g);
float far=smoothstep(900.,150.,length(p));h*=far;g*=far;vec2 s=toShip(p);float b=bow(s);hB=b;float e=.35;vec2 gb=vec2(bow(s+vec2(e,0.))-b,bow(s+vec2(0.,e))-b)/e*2.3;float c=cos(head),n=sin(head);
g+=vec2(gb.x*c+gb.y*n,-gb.x*n+gb.y*c);h+=b*2.3;
transformed.y+=h;vec3 objectNormal=vec3(0.,1.,0.);vec3 transformedNormal=normalize(normalMatrix*objectNormal);vec4 worldPosition=modelMatrix*vec4(transformed,1.);W=worldPosition.xyz;G=vec3(-g.x,1.,-g.y);
#include <shadowmap_vertex>
gl_Position=projectionMatrix*viewMatrix*worldPosition;}`,
fragmentShader:`uniform float flat_;
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
uniform float t,head,ds;uniform vec2 off;uniform sampler2D sea,foam,sky;uniform float skyR;uniform vec3 sunD;varying vec3 W;varying vec3 G;varying float hB;${skyF}${shipF}
vec3 sm(vec2 p,float s,vec2 v,float r){float c=cos(r),n=sin(r);mat2 m=mat2(c,n,-n,c);vec3 q=texture2D(sea,(m*(p+v*t))/s).rgb*6.-3.;return vec3(q.xy*m,q.z);}
void main(){vec2 p=W.xz+off;vec3 V=cameraPosition-W;float D=length(V);V/=D;D/=ds;
vec3 a=sm(p,173.,vec2(-1.9,-.9),.2),b=sm(p,61.,vec2(-1.3,-.9),0.),c=sm(p,23.7,vec2(-.9,-.75),.55),d=sm(p,8.9,vec2(-.5,-.55),-.4),e=sm(p,3.1,vec2(-.25,-.4),1.1);
float fd=smoothstep(110.,18.,D),fc=smoothstep(420.,60.,D);
vec2 s=G.xz*-1.+a.xy*.045+b.xy*.062+c.xy*.066*mix(.55,1.,fc)+d.xy*.050*mix(.25,1.,smoothstep(320.,50.,D))+e.xy*.034*fd;
vec2 q=toShip(W.xz);float ax=62.-q.x,hwx=hw(q.x),side=abs(q.y)-hwx;
// ---- foam: bow sheet, lace left behind along the hull, churned stern wake ----
vec2 fq=vec2(q.x+t*5.2,q.y*sign(q.y)-max(ax,0.)*.10*1.);vec2 wob=(texture2D(sea,q/90.+t*.01).rg-.5)*9.;
vec3 f1=texture2D(foam,(vec2(q.x+t*5.2,q.y)+wob*.7)/27.).rgb,f2=texture2D(foam,(vec2(q.x+t*5.2,q.y)+wob)/9.3+.37).rgb,f3=texture2D(foam,(vec2(q.x+t*5.2,q.y)-wob)/71.).rgb;
float lace=clamp(f1.r*.75+f2.r*.55,0.,1.),solid=clamp(f1.g*.6+f2.g*.6,0.,1.);
float aft=max(ax,0.),wid=2.2+.215*aft,inb=smoothstep(-2.5,0.,ax)*smoothstep(-150.,-60.,q.x);
float sheet=inb*smoothstep(wid,wid*.35,side+wob.y*.35)*smoothstep(-2.5,1.5,ax)*step(-.6,side);
float den=sheet*(.26+1.0*exp(-aft/30.))+inb*smoothstep(2.6,.0,side)*(.50+.5*exp(-aft/60.))+hB*1.35*exp(-aft/55.);
float as=-59.-q.x;float ww=8.2+.075*max(as,0.);float stern=smoothstep(-1.,4.,as)*smoothstep(ww,ww*.45,abs(q.y)+wob.y*.6)*(.95*exp(-max(as,0.)/75.)+.22*exp(-max(as,0.)/400.));
float arm=smoothstep(3.+.05*aft,0.,abs(side-wid*.96+wob.x*.5))*smoothstep(10.,60.,aft)*exp(-aft/170.)*.30;
den=max(max(den,stern),arm);
float caps=smoothstep(2.2,3.1,b.z*.62+c.z*.75+d.z*.35+a.z*.45)*smoothstep(700.,60.,D)*.34;den=max(den,caps);
float tx=lace*.66+solid*.50+f3.b*.12;float F=smoothstep(.98-den*.98,1.42-den*.80,tx);F*=smoothstep(.02,.22,den)*(.55+.45*smoothstep(.1,.8,den));
float aer=clamp(den*.75+stern*.4,0.,1.); // air under the surface turns the water green
s*=mix(1.,1.35,aer);vec3 N=normalize(vec3(-s.x,1.,-s.y));
float nv=max(dot(N,V),.02);
// steep far waves hide each other, so the mirror angle never quite reaches grazing
float vr=.0030+.0105*smoothstep(40.,900.,D);float fr=.02+.98*pow(1.-max(nv,sqrt(vr)*1.25),5.);fr/=1.+18.*vr;
vec3 Rf=reflect(-V,N);Rf.y=abs(Rf.y)+.015;Rf=normalize(Rf);
vec3 ref=min(skyAt(Rf,2.2+2.*smoothstep(50.,600.,D)),vec3(mix(1.5,.42,smoothstep(.35,.8,V.y))));
// the hull mirrored in the water beside it
{vec2 rd=toShip(Rf.xz);if(rd.y*q.y<0.&&side>-.5){float k=side/max(abs(rd.y),.02);float hx=q.x+rd.x*k,hy=Rf.y*k;float in_=smoothstep(70.,52.,abs(hx-1.))*smoothstep(11.5+wob.x*.3,7.5+wob.x*.3,hy);vec3 hc=mix(vec3(.03,.028,.06),vec3(.012,.042,.15),smoothstep(.6,1.4,hy));hc*=.55+.75*max(0.,sign(q.y)*sunD.z);ref=mix(ref,hc,in_*.80);}}
float sh=getShadowMask();vec3 sunC=vec3(1.,.80,.56)*6.2;
vec3 deep=mix(vec3(.0035,.0165,.031),vec3(.006,.026,.043),clamp(a.z*.22+.5,0.,1.));
deep*=clamp(1.+2.6*dot(s,-sunD.xz),.35,2.2);float crest=max(0.,b.z*.5+c.z*.3+W.y*.7)*pow(clamp(dot(V,-normalize(sunD-N*.4)),0.,1.),2.);
vec3 body=deep*(.62+.42*sh)+vec3(.004,.060,.062)*crest*.55*sh;
body=mix(body,vec3(.030,.155,.175)*(.42+.62*sh),aer*.62);
vec3 H=normalize(V+sunD);float nh=max(dot(N,H),0.),r2=vr*2.+.0016;float tn=(1.-nh*nh)/(nh*nh);float Ds=exp(-tn/r2)/(3.14159*r2*nh*nh*nh*nh);float hf=.02+.98*pow(1.-max(dot(H,V),0.),5.);
vec3 glint=sunC*Ds*hf/max(4.*nv,.25)*sh*max(dot(N,sunD),0.);glint=min(glint,vec3(9.));
vec3 col=mix(body,ref,fr)+glint*(1.-F);
float fl=.55+.45*lace;vec3 fN=normalize(vec3(-s.x*1.6-(f2.b-.5)*.5,1.,-s.y*1.6-(f2.g-.5)*.5));
vec3 fco=vec3(.78,.83,.86)*(vec3(.20,.27,.36)*1.05+sunC*.185*sh*max(dot(fN,sunD),0.)*1.15)*fl;
col=mix(col,fco,F*.94);
float hz=1.-exp(-pow(D/4200.,1.8));vec3 hzc=skyAt(normalize(vec3(-V.x,.012,-V.z)),3.);col=mix(col,hzc,hz*.92);
gl_FragColor=vec4(col,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
if(flat_>0.){vec3 c=gl_FragColor.rgb;float l=dot(c,vec3(.3,.59,.11));c=mix(c,mix(vec3(.035,.105,.27),vec3(.93,.96,1.),smoothstep(.05,.95,l)),.62);c=mix(c,vec3(1.),smoothstep(6.,190.,W.z));gl_FragColor.rgb=mix(gl_FragColor.rgb,c,flat_);}
gl_FragColor.rgb+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;}`}));
water.receiveShadow=true;water.frustumCulled=false;water.renderOrder=-5;scene.add(water);

// ---------- state ----------
CARGO.forEach((n,i)=>{if(K[n])K[n].value=i?0:1});let now=0,time=0,dirty=3,W=1,H=1,dpr=1,slow=0,scale=1;const kk=CARGO.map((_,i)=>i?0:1),off=new T.Vector2();
const lerpA=(a,b,t)=>a+(((b-a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI)*t;
function cranesTo(i,m){const live=[];cranes.forEach((c,j)=>{const p=POSE[i][j],y=lerpA(c.yaw,p[0],m),e=mix(c.el,p[1],m),d=mix(c.drop,p[2],m);if(Math.abs(y-c.yaw)+Math.abs(e-c.el)+Math.abs(d-c.drop)>1e-4)dirty=2;c.yaw=y;c.el=e;c.drop=d;
 c.turn.rotation.y=y;c.luff.rotation.z=e;const bx=1.5,by=1.2,cy=Math.cos(y),sy=Math.sin(y),pt=(r,h,s,o)=>o.set(c.x+r*cy+s*sy,20.2+h,c.z-r*sy+s*cy);
 pt(bx+Math.cos(e)*JL,by+Math.sin(e)*JL,0,c.tip);const hk=c.tip.y-c.drop;c.hook.position.set(c.tip.x,hk,c.tip.z);c.hook.rotation.y=y;c.grab.position.copy(c.hook.position);c.grab.rotation.y=y;
 const g=i===5&&kk[5]>.02;c.grab.visible=g;c.hook.visible=!g;
 [-.3,.3].forEach((s,n)=>{pt(bx+Math.cos(e)*JL,by+Math.sin(e)*JL-.3,s,va.set(0,0,0)&&vb);const a=vb.clone();const b=new T.Vector3(c.hook.position.x+s*sy,hk+1.6,c.hook.position.z+s*cy);span(c.l[n],a,b,.05)});
 [-.7,.7].forEach((s,n)=>{const a=pt(-.6,7.6,s,V()),b=pt(bx+Math.cos(e)*JL-.4*Math.sin(e),by+Math.sin(e)*JL+.5*Math.cos(e),s*.6,V());span(c.l[2+n],a,b,.05);const b2=pt(bx+Math.cos(e)*JL*.5-1.05*Math.sin(e),by+Math.sin(e)*JL*.5+1.05*Math.cos(e),s*.8,V());span(c.l[4+n],a,b2,.045)})})
 const on=kk[4]>.98&&i===4;slings.forEach((l,n)=>{l.visible=on;if(on){const c=cranes[n>>1],p=c.hook.position,s=n%2?1:-1;span(l,new T.Vector3(p.x,p.y-1.1,p.z),new T.Vector3((n>>1)?-14:12,17.7,-.9+s*2.1),.11)}})}
// the nearest thing the camera can see (the ship's box or the water below it): a near plane that keeps up with it leaves enough depth precision for thin parts to stay still
const nearest=(e,h=0)=>{const c=Math.cos(h),n=Math.sin(h),x=e.x*c-e.z*n,z=e.x*n+e.z*c,q=(v,a,b)=>Math.max(a-v,0,v-b),d=Math.hypot(q(x,-76,78),q(e.y,-6,50),q(z,-15,15));return Math.max(2,Math.min(60,.72*Math.min(d,(e.y-3)*.95)))};
const api={load:1.9,clear:.8,three:T,scene,cam,R,ship,grunge:X.grunge,tex:X,groups,touch(){dirty=3},flat:S.flat_,setCargo(i){now=i},loaded:i=>kk[i],
 size(w,h){W=w;H=h;dpr=Math.min(devicePixelRatio||1,2,Math.sqrt((small?2.6e6:4.6e6)/(w*h)))*scale;R.setPixelRatio(dpr);R.setSize(w,h,false);cam.aspect=w/h},
 // eye and target in metres, shift in fractions of the screen, head in radians
 draw(dt,{eye,at,up:u,fov,sx=0,sy=0,head=0,speed=1}){
  time+=still?0:dt;off.x+=still?0:dt*5.2*Math.cos(head)*speed;off.y+=still?0:-dt*5.2*Math.sin(head)*speed;
  CARGO.forEach((n,i)=>{const on=i===now,v=still?+on:cl(kk[i]+(on?dt/api.load:-dt/api.clear));if(v!==kk[i]||kk[i]===undefined){kk[i]=v;dirty=2}if(groups[n]){K[n].value=v;groups[n].visible=v>.002}});
  const c=1-ss(0,.7,kk[5]);if(K.covers.value!==c){K.covers.value=c;dirty=2}groups.covers.visible=c>.002;
  cranesTo(now,still||dt===0?1:1-Math.exp(-dt*2.4));
  if(Math.abs(ship.rotation.y-head)>.0008){ship.rotation.y=head;dirty=2}
  WU.ds.value=Math.max(1,eye.distanceTo(at)/200);WU.t.value=U.t.value=time;WU.head.value=head;WU.off.value.copy(off);water.position.y=still?0:Math.sin(time*.55)*.22;
  cam.up.copy(u||up);cam.position.copy(eye);cam.fov=fov;cam.lookAt(at);cam.near=nearest(eye,head);cam.setViewOffset(W,H,-sx*W,-sy*H,W,H);dome.position.copy(eye);
  if(dirty>0){R.shadowMap.needsUpdate=true;dirty--}R.render(scene,cam);
  if(dt>.03&&!still){if(++slow>40&&scale>.6){scale*=.85;slow=0;api.size(W,H)}}else slow=Math.max(0,slow-1)}
};
// warm up: send every cargo to the graphics card now, so nothing stutters on the first swap
Object.values(groups).forEach(g=>g.visible=true);cam.position.set(160,60,-90);cam.lookAt(0,0,0);api.size(innerWidth,innerHeight);if(R.compileAsync)await R.compileAsync(scene,cam);R.shadowMap.needsUpdate=true;R.render(scene,cam);dirty=3;
return api}
