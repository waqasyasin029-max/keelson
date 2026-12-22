// Vehicles service: cars and trucks dropped onto the empty deck, in lanes, like any other load.
// Ship coordinates in metres: bow at +x, stern at -x, the side the camera sees is -z, main deck about y 8.8.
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
 // ---------- the load: lanes of cars and trucks on the hatch covers, parked fore and aft (cranes stand at x -14 and 30 on the far side) ----------
 const DECK=8.86,COLS=['#d6431c','#e9e6dc','#17474f','#c9c2ae','#2d3236','#e9e6dc','#d6431c','#8b9499'];let ci=0;
 const LANES=[[-6.5,'TCCTCCTCCCCCC'],[-3.3,'CCTCCCTCCCCCC'],[-.1,'TCCCTCCCTCCCC'],[3.1,'CCCTCCCCTCCCC'],[6.0,'CCCCCCCCCCCCCCC']],fleet=[];
 for(const[z,row]of LANES){let x=44.5;for(const t of row){const v=t==='T'?truck():car(COLS[ci++%COLS.length]),L=t==='T'?10.8:4.5;
   if(x-L<-36.8)break;const cx=x-L/2+(t==='T'?.05:0);v.rotation.y=Math.PI/2;v.position.set(cx,DECK,z);root.add(v);fleet.push({v,y:DECK,ph:rnd()*.62+(44.5-cx)/81*.18});x-=L+1.1}}
 const c01=x=>Math.max(0,Math.min(1,x));
 // compile now so the first frame they show does not stall
 root.visible=true;S.R.compile(S.scene,S.cam);root.traverse(o=>{const m=o.material;for(const q of[].concat(m||[]))if(q.map)S.R.initTexture(q.map)});root.visible=false;
 let was=-1;
 // u: 0..1 how far the load has come aboard. Each vehicle drops from above in its own turn, as the containers do
 return u=>{if(Math.abs(u-was)<1e-4)return;was=u;S.touch();root.visible=u>.02;if(!root.visible)return;
  for(const f of fleet){const v=c01((u*1.75-f.ph)/.75);f.v.visible=v>.30;f.v.position.y=f.y+(1-v)**3*15}}}
