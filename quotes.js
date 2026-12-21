// Three promises painted on the ship's own containers: one stack for each, one line on each box.
const L=12.192,CW=2.438,CH=2.591,BASE=8.92,STEP=CH+.03,FACE=-9.702; // metres, same stowage plan as the ship model
const [BLUE,YELLOW,RED]=[{paint:'#d6431c',ink:'#ffffff'},{paint:'#e3ddcd',ink:'#12343b'},{paint:'#17474f',ink:'#ffffff'}];
// wide screens get three lines, upright ones four shorter lines on four boxes, so the letters stay large on a phone
const set=q=>q.map(s=>({...s,y:BASE+(s.t+(s.lines.length-1)/2)*STEP+CH/2})); // y: middle of the stack
export const WIDE_SET=set([
 {...BLUE,x:20.2,t:0,bay:2,lines:["every box tracked", "from the first gate", "to the last mile"]},
 {...YELLOW,x:6.9,t:1,bay:3,lines:["sailing day", "is sailing day.", "no rolled cargo."]},
 {...RED,x:-10.4,t:1,bay:4,lines:["one person", "answers the phone,", "start to finish."]}]);
export const TALL_SET=set([
 {...BLUE,x:20.2,t:0,bay:2,lines:["every box", "tracked from", "the first gate", "to the last mile"]},
 {...YELLOW,x:6.9,t:1,bay:3,lines:["sailing day", "is sailing day.", "no rolled", "cargo."]},
 {...RED,x:-10.4,t:0,bay:4,lines:["one person", "answers", "the phone,", "start to finish."]}]);
export const FRONT=FACE;
export function paintQuotes(S,small){const made=[];return(on,tall)=>{const k=tall?1:0;if(!made[k]&&on!==null)made[k]=build(S,small,tall?TALL_SET:WIDE_SET);made.forEach((f,i)=>f(i===k&&!!on))}}
function build(S,small,STACKS){
 const T=S.three,all=new T.Group(),boxes=[];all.visible=false;S.ship.add(all);
 // the corrugated side, facing the camera, with darker grooves
 const P=[],N=[],U=[],C=[],I=[],x0=-L/2+.17,x1=L/2-.17,y0=.17,y1=CH-.13,n=43,w=(x1-x0)/n,out=-.045,dep=.028;
 const quad=(a,az,b,bz,s0,s1)=>{const k=P.length/3,dx=b-a,dz=bz-az,l=Math.hypot(dx,dz);for(const[x,z,s]of[[a,az,s0],[b,bz,s1]])for(const y of[y0,y1]){P.push(x,y,z);N.push(dz/l,0,-dx/l);U.push(.5-x/L,y/CH);const v=s*(y===y1?.86:1);C.push(v,v,v)}I.push(k,k+1,k+2,k+2,k+1,k+3)};
 for(let i=0;i<n;i++){const a=x0+i*w;quad(a,out,a+w*.40,out,1,1);quad(a+w*.40,out,a+w*.52,out+dep,.92,.66);quad(a+w*.52,out+dep,a+w*.88,out+dep,.70,.84);quad(a+w*.88,out+dep,a+w,out,.72,.96)}
 const side=new T.BufferGeometry(),F=(q,k)=>new T.Float32BufferAttribute(q,k);side.setAttribute('position',F(P,3));side.setAttribute('normal',F(N,3));side.setAttribute('uv',F(U,2));side.setAttribute('color',F(C,3));side.setIndex(I);
 // frame, corner castings and the box behind it, all in one piece
 const fp=[],fn=[],fc=[],fi=[],put=(sx,sy,sz,x,y,z,k=1)=>{const g=new T.BoxGeometry(sx,sy,sz),o=fp.length/3,p=g.attributes.position,q=g.attributes.normal;for(let i=0;i<p.count;i++){fp.push(p.getX(i)+x,p.getY(i)+y,p.getZ(i)+z);fn.push(q.getX(i),q.getY(i),q.getZ(i));fc.push(k,k,k)}for(const i of g.index.array)fi.push(i+o)};
 put(L+.03,CH-.01,CW+.02,0,CH/2,CW/2+.012,.8);put(L+.03,.17,.10,0,.085,-.015);put(L+.03,.13,.10,0,CH-.065,-.015);
 for(const s of[1,-1]){put(.18,CH,.11,s*(L/2-.075),CH/2,-.02);for(const y of[.06,CH-.06]){put(.20,.13,.13,s*(L/2-.085),y,-.02,.82);put(.10,.055,.02,s*(L/2-.085),y,-.088,.05)}put(.36,.11,.02,s*1.05,.085,-.068,.06)}
 const frame=new T.BufferGeometry();frame.setAttribute('position',F(fp,3));frame.setAttribute('normal',F(fn,3));frame.setAttribute('color',F(fc,3));frame.setIndex(fi);
 const worn=(m,key,ink)=>{m.onBeforeCompile=s=>{s.uniforms.grunge={value:S.grunge};if(ink)s.uniforms.ink={value:new T.Color(ink)};s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vQ;').replace('#include <begin_vertex>','#include <begin_vertex>\nvQ=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D grunge;varying vec3 vQ;'+(ink?'uniform vec3 ink;float isInk=0.;':'')).replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+(ink?'normal=normalize(mix(normal,normalize((viewMatrix*vec4(0.,0.,-1.,0.)).xyz),isInk*.9));':'')).replace('#include <color_fragment>',`${ink?'vec3 plain=diffuseColor.rgb;isInk=1.-smoothstep(.12,.42,distance(sqrt(plain),sqrt(ink)));':''}
#include <color_fragment>
{vec3 g=texture2D(grunge,vQ.xy*.085).rgb;float r=texture2D(grunge,vec2(vQ.x*.17,vQ.y*.02)).b;diffuseColor.rgb*=(.84+.20*r)*(.90+.16*g.b);diffuseColor.rgb*=1.-.30*smoothstep(.72,1.,g.r);diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.25,.65,.10))),diffuseColor.rgb,.88);}
${ink?'diffuseColor.rgb=mix(diffuseColor.rgb,plain*.97,isInk*.88);':''}`)};m.customProgramCacheKey=()=>key;return m};
 const W=small?1536:2048,h=Math.round(W*CH/L);
 STACKS.forEach((s,k)=>{const c=document.createElement('canvas');c.width=W;const n=s.lines.length;c.height=h*n;const g=c.getContext('2d'),f=z=>`800 ${z}px "Syne",sans-serif`;
  g.fillStyle=s.paint;g.fillRect(0,0,W,h*n);g.fillStyle=s.ink;g.font=f(100);const z=Math.min(W*.905/Math.max(...s.lines.map(q=>g.measureText(q).width))*100,h*.92);
  s.lines.forEach((q,i)=>{g.font=f(z);g.textAlign='center';g.fillText(q,W/2,h*(i+.53)+z*.30);
   g.globalAlpha=.8;g.textAlign='right';g.font=`700 ${h*.072}px "Inter",Arial,sans-serif`;g.fillText('KLSU 48'+(2917+k*311+i*74)+' '+(4+i),W*.972,h*(i+.145));g.globalAlpha=1});
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;
  const m=worn(new T.MeshStandardMaterial({map:t,vertexColors:true,roughness:.52,metalness:.02}),'quote',s.ink),b=worn(new T.MeshStandardMaterial({color:s.paint,vertexColors:true,roughness:.52,metalness:.02}),'quoteframe');
  for(let i=0;i<n;i++){const u=side.clone(),a=u.attributes.uv=side.attributes.uv.clone();for(let j=0;j<a.count;j++)a.setY(j,(n-1-i+a.getY(j))/n);
   const o=new T.Group();o.add(new T.Mesh(u,m),new T.Mesh(frame,b));o.children.forEach(q=>q.castShadow=q.receiveShadow=true);const tier=s.t+n-1-i;o.userData={y:BASE+tier*STEP,ph:.62*s.bay/6+.1*tier};o.position.set(s.x,o.userData.y,FACE);all.add(o);boxes.push(o)}
  S.R.initTexture(t)});
 all.visible=true;S.R.compile(S.scene,S.cam);all.visible=false;
 let was=-1;
 return on=>{const u=on?S.loaded(0):0;if(u===was)return;was=u;S.touch();all.visible=u>.02; // they are lowered into place together with the other containers
  boxes.forEach(o=>{const v=Math.max(0,Math.min(1,(u*1.75-o.userData.ph)/.75));o.visible=v>.30;o.position.y=o.userData.y+(1-v)**3*15})}}
