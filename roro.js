// Vehicles service: the ship lies alongside a quay, a side ramp comes down, a car and a truck drive up it and park on deck.
// Ship coordinates in metres: bow at +x, stern at -x, the side the camera sees is -z, main deck about y 8.8.
const RX=14,RW=7.2,HY=8.95,HZ=-10.55,QY=2.05,QZ=-12.2,RL=16.4;      // ramp hinge (x, width, height, side), quay top and edge, ramp length
const SLOPE=Math.asin((HY-QY)/RL),FOOT=HZ-RL*Math.cos(SLOPE);       // ramp angle when down, where it meets the quay
export const RAMP={x:RX,y:(HY+QY)/2,z:(HZ+FOOT)/2};
export function makeRoro(S){
 const T=S.three,root=new T.Group();root.visible=false;S.ship.add(root);
 const kit=()=>{const P=[],N=[],U=[],C=[],I=[];const k={add(g,mx,c=1){const o=P.length/3,p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv,v=new T.Vector3(),nm=new T.Matrix3().getNormalMatrix(mx),cc=c.isColor?c:new T.Color(c,c,c);
   for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(mx);P.push(v.x,v.y,v.z);v.fromBufferAttribute(n,i).applyMatrix3(nm).normalize();N.push(v.x,v.y,v.z);U.push(u?u.getX(i):0,u?u.getY(i):0);C.push(cc.r,cc.g,cc.b)}const ix=g.index?g.index.array:[...Array(p.count).keys()];for(const i of ix)I.push(i+o);return k},
  box(sx,sy,sz,x,y,z,c=1,rx=0){const m=new T.Matrix4().makeRotationX(rx);m.setPosition(x,y,z);return k.add(new T.BoxGeometry(sx,sy,sz),m,c)},
  geo(g,x,y,z,c=1){return k.add(g,new T.Matrix4().makeTranslation(x,y,z),c)},
  wheel(r,w,x,y,z,c=1){const m=new T.Matrix4().makeRotationZ(Math.PI/2);m.setPosition(x,y,z);return k.add(new T.CylinderGeometry(r,r,w,18),m,c)},
  done(mat){const g=new T.BufferGeometry(),F=(a,q)=>new T.Float32BufferAttribute(a,q);g.setAttribute('position',F(P,3));g.setAttribute('normal',F(N,3));g.setAttribute('uv',F(U,2));g.setAttribute('color',F(C,3));g.setIndex(I);mat.vertexColors=true;const m=new T.Mesh(g,mat);m.castShadow=m.receiveShadow=true;return m}};return k};
 const std=o=>new T.MeshStandardMaterial({roughness:.7,metalness:0,...o});
 const canvas=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
 let seed=11;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
 // ---------- quay: concrete slab, steel cap on the edge, rubber fenders, bollards, painted lane ----------
 const quay=new T.Group();root.add(quay);
 const slab=canvas(1024,512,(g,w,h)=>{g.fillStyle='#8f8d86';g.fillRect(0,0,w,h);for(let i=0;i<9000;i++){const v=rnd();g.fillStyle=`rgba(${v<.5?'60,58,54':'200,198,190'},${rnd()*.09})`;g.fillRect(rnd()*w,rnd()*h,1+rnd()*3,1+rnd()*3)}
  g.strokeStyle='rgba(50,48,44,.35)';g.lineWidth=2;for(let x=0;x<=w;x+=128){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke()}for(let y=0;y<=h;y+=128){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke()}});
 slab.wrapS=slab.wrapT=T.RepeatWrapping;slab.repeat.set(10,2.2);
 const top=new T.Mesh(new T.BoxGeometry(150,6,40),[std({color:'#7c7a74',roughness:.92}),std({color:'#7c7a74',roughness:.92}),std({map:slab,roughness:.9}),std({color:'#55534e'}),std({color:'#6d6b65',roughness:.9}),std({color:'#6d6b65',roughness:.9})]);
 top.position.set(6,QY-3,QZ-20);top.receiveShadow=true;quay.add(top);
 {const k=kit();k.box(150,.22,.55,6,QY+.08,QZ-.27,.85);
  for(let x=-64;x<=76;x+=9){k.box(1.6,1.7,.55,x,QY-1.1,QZ+.25,.18);k.box(.5,.55,.5,x+4.5,QY+.35,QZ-1.4,.22);k.geo(new T.CylinderGeometry(.34,.26,.18,16),x+4.5,QY+.7,QZ-1.4,.22)}
  quay.add(k.done(std({color:'#ffffff',roughness:.55,metalness:.3})))}
 {const k=kit(),y=QY+.012;for(const s of[-1,1])k.box(.16,.01,24,RX+s*(RW/2-.3),y,FOOT-12.2,1);for(let z=FOOT-2;z>FOOT-24;z-=3.2)k.box(.16,.01,1.6,RX,y,z,1);
  quay.add(k.done(std({color:'#f2efe4',roughness:.6})))}
 {const k=kit(),y=QY+.012;for(let x=-60;x<74;x+=5)k.box(2.6,.012,.18,x,y,QZ-.9,x%10?1:.06);quay.add(k.done(std({color:'#f3c330',roughness:.5})))}
 // ---------- side ramp: a ribbed steel plate on a hinge at the deck edge ----------
 const ramp=new T.Group();ramp.position.set(RX,HY,HZ);root.add(ramp);
 {const k=kit();k.box(RW,.28,RL,0,-.14,-RL/2,.42);for(let z=-.6;z>-RL+.3;z-=.62)k.box(RW-.5,.07,.12,0,.035,z,.5);
  for(const s of[-1,1]){k.box(.34,.62,RL,s*(RW/2-.17),.05,-RL/2,.36);k.box(.2,.5,.6,s*(RW/2+.1),-.1,-.35,.3)}
  k.box(RW,.14,1.1,0,-.24,-RL+.55,.5,-.2);ramp.add(k.done(std({color:'#ffffff',roughness:.55,metalness:.45})))}
 {const k=kit();for(const s of[-1,1])for(let z=-.2;z>-RL;z-=1.6)k.box(.36,.64,.8,s*(RW/2-.17),.06,z-.4,1);ramp.add(k.done(std({color:'#f3c330',roughness:.5})))}
 // the gap in the ship's rail where the ramp lands
 const gate=new T.Mesh(new T.BoxGeometry(RW+.4,.5,.4),std({color:'#2b2f33'}));gate.position.set(RX,HY+.05,HZ+.2);root.add(gate);
 // ---------- vehicles: forward is +z, wheels on y 0 ----------
 const glass=std({color:'#1c2a31',roughness:.12,metalness:.6}),tyre=std({color:'#18191b',roughness:.85}),rim=std({color:'#b9bec2',roughness:.35,metalness:.8});
 const lamp=(c,e)=>new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:e,roughness:.3});
 function wheels(g,list,r,w){const ws=[];for(const[x,z]of list){const wg=new T.Group();wg.position.set(x,r,z);const t=new T.Mesh(new T.CylinderGeometry(r,r,w,20).rotateZ(Math.PI/2),tyre),h=new T.Mesh(new T.CylinderGeometry(r*.58,r*.58,w+.02,12).rotateZ(Math.PI/2),rim);t.castShadow=true;wg.add(t,h);g.add(wg);ws.push(wg)}return ws}
 function car(col){const g=new T.Group(),k=kit(),L=4.5,W=1.84;
  k.box(W,.62,L,0,.62,0);k.box(W-.04,.18,L-.5,0,.98,-.05);                       // body and shoulder
  const cab=new T.BoxGeometry(W-.18,.56,2.3),p=cab.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)>0){p.setZ(i,p.getZ(i)*.62-.12);p.setX(i,p.getX(i)*.9)}cab.computeVertexNormals();k.geo(cab,0,1.35,-.25);
  g.add(k.done(std({color:col,roughness:.28,metalness:.55})));
  const gl=new T.BoxGeometry(W-.14,.46,2.16),q=gl.attributes.position;for(let i=0;i<q.count;i++)if(q.getY(i)>0){q.setZ(i,q.getZ(i)*.62-.12);q.setX(i,q.getX(i)*.9)}gl.computeVertexNormals();const gm=new T.Mesh(gl,glass);gm.position.set(0,1.33,-.25);g.add(gm);
  for(const s of[-1,1]){const f=new T.Mesh(new T.BoxGeometry(.42,.12,.05),lamp('#fff6dc',.9));f.position.set(s*.62,.8,L/2+.005);const b=new T.Mesh(new T.BoxGeometry(.4,.1,.05),lamp('#ff3020',.7));b.position.set(s*.64,.86,-L/2-.005);g.add(f,b)}
  const ws=wheels(g,[[-.84,1.4],[.84,1.4],[-.84,-1.4],[.84,-1.4]],.36,.26);g.userData={ws,r:.36,len:L};return g}
 function truck(){const g=new T.Group(),k=kit(),W=2.5;
  k.box(W,2.0,2.3,0,1.75,4.15);k.box(W-.1,.7,.2,0,1.0,5.31,.25);k.box(W,.5,9.6,0,.85,-.6,.3);  // cab, grille, chassis
  g.add(k.done(std({color:'#e9e6dc',roughness:.4,metalness:.3})));
  const side=canvas(1024,384,(c,w,h)=>{c.fillStyle='#17474f';c.fillRect(0,0,w,h);c.fillStyle='rgba(255,255,255,.06)';for(let x=0;x<w;x+=32)c.fillRect(x,0,3,h);c.fillStyle='#ffffff';c.font='700 150px "Syne","Arial Black",sans-serif';c.textBaseline='middle';c.fillText('keelson',70,h*.52);c.fillStyle='#d6431c';c.fillRect(0,h-26,w,26)});
  const end=std({color:'#17474f',roughness:.55}),sm=std({map:side,roughness:.5}),sm2=std({map:side,roughness:.5});
  const box=new T.Mesh(new T.BoxGeometry(W,3.0,7.6),[sm,sm2,end,end,end,end]);box.position.set(0,2.6,-1.3);box.castShadow=box.receiveShadow=true;g.add(box);
  sm2.map=side.clone();sm2.map.repeat.x=-1;sm2.map.offset.x=1;sm2.map.wrapS=T.RepeatWrapping;sm2.map.needsUpdate=true;
  const wind=new T.Mesh(new T.BoxGeometry(W-.2,.8,.06),glass);wind.position.set(0,2.25,5.31);g.add(wind);
  for(const s of[-1,1]){const sw=new T.Mesh(new T.BoxGeometry(.06,.62,1.1),glass);sw.position.set(s*(W/2+.005),2.3,4.4);g.add(sw);
   const f=new T.Mesh(new T.BoxGeometry(.36,.16,.05),lamp('#fff6dc',.9));f.position.set(s*.86,1.05,5.42);const b=new T.Mesh(new T.BoxGeometry(.3,.14,.05),lamp('#ff3020',.7));b.position.set(s*.9,1.0,-5.13);g.add(f,b)}
  const ws=wheels(g,[[-1.05,4.1],[1.05,4.1],[-1.05,-2.6],[1.05,-2.6],[-1.05,-3.9],[1.05,-3.9]],.52,.4);g.userData={ws,r:.52,len:10.8};return g}
 const vCar=car('#d6431c'),vTruck=truck();root.add(vCar,vTruck);
 // ---------- paths: from the quay, up the ramp, onto the deck ----------
 const lane=(z0,z1)=>[[RX,QY,z0],[RX,QY,FOOT-1.4],[RX,QY,FOOT],[RX,HY,HZ],[RX,HY+.12,HZ+1.2],[RX,HY+.12,z1]];
 const paths=[{v:vCar,P:lane(-29,5.6),lift:0},{v:vTruck,P:lane(-41.5,-3.6),lift:0}];
 paths.forEach(o=>{let s=0;o.L=[0];for(let i=1;i<o.P.length;i++){s+=Math.hypot(...o.P[i].map((a,j)=>a-o.P[i-1][j]));o.L.push(s)}o.len=s});
 const at=(o,d)=>{d=Math.max(0,Math.min(o.len,d));let i=1;while(i<o.L.length-1&&o.L[i]<d)i++;const t=(d-o.L[i-1])/(o.L[i]-o.L[i-1]||1);return o.P[i-1].map((a,j)=>a+(o.P[i][j]-a)*t)};
 function place(o,s,slide){const v=o.v,half=v.userData.len*.42,d=s*o.len,f=at(o,d+half),b=at(o,d-half),c=at(o,d);
  v.position.set(c[0]+(d<o.L[2]?slide:0),(f[1]+b[1])/2,c[2]);  // still on the quay: it moves with the quayv.rotation.set(-Math.atan2(f[1]-b[1],f[2]-b[2]),0,0);
  v.userData.ws.forEach(w=>w.rotation.x=d/v.userData.r)}
 const e=x=>x<=0?0:x>=1?1:x*x*(3-2*x),c01=x=>Math.max(0,Math.min(1,x));
 // compile now so the first frame of the scene does not stall
 root.visible=true;S.R.compile(S.scene,S.cam);root.traverse(o=>{const m=o.material;for(const q of[].concat(m||[]))if(q.map)S.R.initTexture(q.map)});root.visible=false;
 let was='';
 // show: 0..1 how present the quay scene is; q: 0..1 progress through the service
 return(show,q)=>{const key=show.toFixed(4)+'|'+q.toFixed(4);if(key===was)return;was=key;S.touch();root.visible=show>.004;if(!root.visible)return;
  const slide=(q<.5?1:-1)*(1-e(show))*170;quay.position.x=slide;  // the ship comes alongside, later leaves: the quay slides past
  const open=e(c01((q-.16)/.16))*(1-e(c01((q-.84)/.1)));ramp.rotation.x=Math.PI+(-SLOPE-Math.PI)*open;  // folded flat on deck, up over the side, down to the quaygate.visible=open<.02;
  place(paths[0],e(c01((q-.30)/.28)),slide);place(paths[1],e(c01((q-.40)/.38)),slide);
}}
