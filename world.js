import * as T from 'https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js';
export function buildWorld(scene){
 const solids=[],targets=[],batches=new Map();
 const cube=new T.BoxGeometry(1,1,1), crown=new T.IcosahedronGeometry(1,0);
 let seed=3417;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const road=0x42474a,walk=0x929087,curb=0xb1a99a,grass=0x68764d,soil=0x68533c,iron=0x4e5755,wood=0x876548;
 function put(geo,x,y,z,w,h,d,c,solid=false){let key=geo.uuid;if(!batches.has(key))batches.set(key,{geo,items:[]});batches.get(key).items.push({x,y,z,w,h,d,c});if(solid)solids.push({x,z,w,d});}
 const box=(x,y,z,w,h,d,c,s=false)=>put(cube,x,y,z,w,h,d,c,s);
 const footpaths=[]; const paved=[]; const slab=(x,z,w,d,c,y=.035)=>{box(x,y,z,w,.06,d,c);paved.push({x,z,w,d});};
 // Flat terrain and one straight highway along the southern edge.
 box(0,-.25,0,190,.4,190,grass);
 slab(0,0,146,9,road,0);
 for(const side of [-1,1]){
  slab(0,side*5.4,156,1.8,walk,.04);
  slab(0,side*4.55,156,.22,curb,.07);
 }
 for(let x=-75;x<76;x+=5)slab(x,0,2,.12,0xc3b995,.075);
 function tree(x,z,scale=1){
  if(solids.some(s=>Math.abs(x-s.x)<s.w/2+1.1*scale&&Math.abs(z-s.z)<s.d/2+1.1*scale)||paved.some(s=>Math.abs(x-s.x)<s.w/2+.5&&Math.abs(z-s.z)<s.d/2+.5))return;
  box(x,1.1*scale,z,.28*scale,2.2*scale,.28*scale,wood,true);put(crown,x,3*scale,z,1.65*scale,1.8*scale,1.65*scale,0x506b3c);}
 function bush(x,z){put(crown,x,.48,z,.65,.55,.65,0x587441);}
 function lamp(x,z){box(x,2,z,.13,4,.13,iron);solids.push({x,z,w:.25,d:.25});box(x+.28,3.95,z,.7,.13,.34,0xccc1a1);}
 function bench(x,z){targets.push({x,z,type:"bench"});box(x,.52,z,1.7,.15,.55,wood,true);box(x,.86,z+.23,1.7,.5,.12,wood);for(const a of [-.6,.6])box(x+a,.25,z,.12,.5,.45,iron);}
 // The central carriageway must remain clear of street furniture.
 bench(0,-6.8);bench(0,6.8);lamp(-7,-6.8);lamp(7,6.8);
 function house(x,z,w,d,c){
  box(x,7.3,z,w,14.6,d,c,true);box(x,14.75,z,w+.4,.3,d+.4,0x555954);
  for(let f=0;f<5;f++){let y=1.65+f*2.85;
   for(const s of [-1,1]){
    box(x,y-1.22,z+s*(d/2+.03),w,.08,.07,0x85857c);
    for(let a=-w/2+1.4;a<w/2-.6;a+=2.8){
     box(x+a,y,z+s*(d/2+.05),1.35,1.3,.1,0x394b51);
     box(x+a,y-.7,z+s*(d/2+.14),1.6,.12,.3,0xb0a99a);
     if(f>0&&Math.round((a+w/2)*10)%4===0){box(x+a,y-.8,z+s*(d/2+.42),1.8,.18,.9,0x777a72);box(x+a,y-.42,z+s*(d/2+.84),1.8,.6,.1,0x85877d);}
    }
    for(let b=-d/2+1.4;b<d/2-.6;b+=2.8)box(x+s*(w/2+.05),y,z+b,.1,1.3,1.35,0x394b51);
   }
  }
  for(let a=-w/2+3;a<w/2-1;a+=8){box(x+a,1.05,z+d/2+.08,1.2,2.1,.16,0x514b41);box(x+a,2.25,z+d/2+.4,1.8,.15,.9,0x77786e);}
 }
 function path(x,z,tx,tz){ // orthogonal footpaths inside each block
  if(Math.abs(tx-x)>.1)footpaths.push({x,z,tx,tz:z});
  if(Math.abs(tz-z)>.1)footpaths.push({x:tx,z,tx,tz});
  if(Math.abs(tx-x)>.1)slab((x+tx)/2,z,Math.abs(tx-x)+1.4,1.4,0x8c8777,.005);
  if(Math.abs(tz-z)>.1)slab(tx,(z+tz)/2,1.4,Math.abs(tz-z)+1.4,0x8c8777,.008);
 }
 function garage(x,z){box(x,1.25,z,2.8,2.5,4,0x777a70,true);box(x,2.55,z,3,.18,4.2,0x555a54);box(x,1.15,z+2.03,2.35,2.1,.1,0x505c5b);for(let y=.4;y<2.1;y+=.4)box(x,y,z+2.1,2.3,.035,.04,0x737d76);}
 function shop(x,z,c){box(x,1.6,z,6,3.2,4.5,c,true);box(x,3.3,z,6.5,.25,5,0x555b56);box(x,1.5,z+2.3,4.5,1.6,.1,0x40545b);box(x,2.8,z+2.35,5,.45,.12,0x9b7751);}
 function play(x,z){slab(x,z,8,7,0xa18b69,.08);for(const a of [-1.8,1.8])box(x+a,1.05,z,.14,2.1,.14,wood);box(x,2.1,z,3.8,.16,.16,wood);for(const a of [-.7,.7]){box(x+a,1.25,z,.05,1.5,.05,iron);box(x+a,.5,z,.6,.12,.4,0x607e88);}box(x+2,.25,z+2,1.8,.5,1.8,wood);}
 function garden(x,z){slab(x,z,7,6,soil,.08);for(let a=-2;a<=2;a+=2){box(x+a,.14,z,1.2,.15,4,0x574632);for(let b=-1.5;b<=1.5;b+=1.5)bush(x+a,z+b);} }
 function bin(x,z){box(x,.6,z,1.6,1.2,.9,0x405e4e,true);box(x,1.24,z,1.7,.12,1,0x30483b);targets.push({x,z,type:"bin",searched:false});}
 function car(x,z,c){box(x,.48,z,1.7,.65,3.7,c,true);box(x,1.02,z-.15,1.45,.65,1.9,c);box(x,1.12,z+.82,1.3,.42,.08,0x394c54);box(x,1.12,z-1.12,1.3,.42,.08,0x394c54);for(const a of [-.85,.85])for(const b of [-1.15,1.15])box(x+a,.3,z+b,.18,.5,.6,0x292d2c);}

 // Three straight driveways, each serving one courtyard north of the highway.
 const colors=[0xa9a397,0xb2a58e,0x999e94];
 for(let i=0;i<3;i++){
  const x=-48+i*39;
  slab(x,-13,4,16,road,.055);
  slab(x,-21,25,4,road,.02);
  house(x,-42,25,9,colors[i]);
  // Footpaths connect the sidewalk and the courtyard, then branch to objects.
  path(x-4,-6,x-4,-36);
  path(x-4,-29,x+9,-29);
  path(x+9,-29,x+9,-35);
  
  if(i===1)play(x+9,-26);else garden(x+9,-26);
  bin(x-6,-23);if(rnd()<.55){bin(x-8,-23);if(rnd()<.4)bin(x-10,-23);}bench(x+4,-33);lamp(x-5.3,-12);
  for(const [a,b] of [[-13,-15],[13,-16],[-13,-39],[13,-39],[3,-37]])tree(x+a,b,.85+rnd()*.25);
 }
 // A second row of houses across the highway, with independent garden paths.
 for(let i=0;i<3;i++){
  const x=-48+i*39;
  house(x,37,25,9,colors[(i+1)%3]);
  path(x,6,x,30);path(x,20,x+9,20);
  garden(x+10,23);bench(x-3,24);bin(x-4,9);if(rnd()<.55){bin(x-6,9);if(rnd()<.4)bin(x-8,9);}
  for(const [a,b] of [[-13,15],[13,13],[-12,30],[13,34]])tree(x+a,b,.85+rnd()*.25);
 }
 // Scrap buyer near the first courtyard, with a separate interaction point.
 shop(-31,-13,0x897b64);targets.push({x:-31,z:-10.4,type:"buyer"});
 // A separate shop for boots, near the scrap buyer.
 shop(8,-13,0x697b89);targets.push({x:8,z:-10.4,type:'store'});
 // Pharmacy in the opposite courtyard, away from the shop and scrap buyer.
 shop(53,22,0x8caaa0);box(53,2.85,24.48,1.5,.42,.12,0x287a58);box(53,2.85,24.55,.42,1.1,.12,0x287a58);targets.push({x:53,z:25,type:"pharmacy"});

 // Second independent road, parallel to the main street.
 slab(0,58,140,7,road,0);
 for(const side of [-1,1])slab(0,58+side*4.3,140,1.4,walk,.04);
 for(let a=-67;a<68;a+=5)slab(a,58,2,.1,0xc3b995,.075);
 // Private sector: a footpath along the frontage, with separate entrances.
 slab(-30,65,58,1.5,0x9a8b70,.035);
 path(-53,65,-53,73);
 path(-34,65,-34,73);
 path(-15,65,-15,73);
 function cottage(a,b,c){
  box(a,1.65,b,8,3.3,6,c,true);
  box(a,3.4,b,8.5,.3,6.5,0x6e5140);
  box(a,1.05,b-3.08,1.2,2.1,.15,wood);
  for(const dx of [-2.5,2.5])box(a+dx,1.8,b-3.08,1.3,1.2,.15,0x52646b);
 }
 cottage(-53,76,0xb6a17f);cottage(-34,76,0xa8967d);cottage(-15,76,0xb5aa91);
 // One garage cooperative, arranged as a single row with a clear apron.
 for(let j=0;j<6;j++)garage(13+j*3.2,73);
 slab(21,68,24,5,road,.04);
 // Small shopping centre facing the second road.
 box(48,2.8,72,17,5.6,9,0xb4a58c,true);
 box(48,5.7,72,17.6,.3,9.5,0x777d76);
 box(48,2.1,67.43,13,2.8,.12,0x50666d);
 slab(48,65,19,3,walk,.05);
 // Spawn shed, with an unobstructed path to the road.
 box(-62,1.3,72,4,2.6,4,wood,true);
 box(-62,2.7,72,4.4,.2,4.4,0x615849);
 path(-62,65,-62,69);
 // One compact dump, separated from the residential plots.
 slab(55,-64,21,15,0x807b68,.035);
 for(let j=0;j<5;j++)bin(48+j*3.2,-65);
 for(let j=0;j<3;j++)box(49+j*5,-.05,-59,2,.4,2,0x756d58);
 // The river is a broad visible water surface with banks at the eastern edge.
 slab(82,0,16,184,0x426e78,.03);
 slab(73,0,2,184,0x85805b,.07);
 for(let z=-90;z<91;z+=3){
  slab(80+rnd()*5,z,1+rnd()*3,.12,0x72939a,.09);
  if(rnd()>.45)tree(70,z,.8+rnd()*.3);
 }
 // Hills rise above the western boundary; overlapping masses form a ridge.
 for(let z=-90;z<=90;z+=9){
  put(crown,-86,1,z,12,8+rnd()*5,12,0x60754a);
  put(crown,-80,.2,z,5,3+rnd()*3,7,0x728451);
  if(rnd()>.4)tree(-74,z,.9);
 }
 for(let x=-72;x<72;x+=10)for(const z of [-88,88]){
  put(crown,x,0,z,10,5+rnd()*4,8,0x697d50);
 }
 solids.push({x:-76,z:0,w:4,d:184},{x:73,z:0,w:2,d:184},
  {x:0,z:-83,w:148,d:3},{x:0,z:83,w:148,d:3});
 // Road markings, drain covers and street details stay on the pavement.
 for(let x=-70;x<70;x+=8){
  for(const z of [-4.25,4.25]){box(x,.09,z,1.1,.035,.28,0x444c4b);for(let k=-2;k<=2;k++)box(x+k*.18,.115,z,.055,.018,.23,0x252e30);}
 }
 for(let x=-68;x<68;x+=12){
  for(const z of [-3.8,3.8])box(x,.085,z,2,.018,.08,0xb7ae91);
 }
 // Flat contact patches beneath buildings and trees are cheap on mobile.
 const patch=new T.CircleGeometry(1,10);const shadowMat=new T.MeshBasicMaterial({color:0x252c22,transparent:true,opacity:.18,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
 const shadowItems=solids.filter(v=>v.w<1&&v.d<1);
 const shadows=new T.InstancedMesh(patch,shadowMat,shadowItems.length);const sd=new T.Object3D();
 shadowItems.forEach((v,i)=>{sd.position.set(v.x,.055,v.z);sd.rotation.x=-Math.PI/2;sd.scale.set(.55,.45,1);sd.updateMatrix();shadows.setMatrixAt(i,sd.matrix);});scene.add(shadows);
 // Grass billboards: transparent hand-drawn texture, always face the camera.
 const gc=document.createElement('canvas');gc.width=64;gc.height=64;
 const g=gc.getContext('2d');
 for(let j=0;j<28;j++){
  const bx=12+rnd()*40, by=58+rnd()*5, h=12+rnd()*34, lean=(rnd()-.5)*25;
  g.fillStyle=['#536b38','#71844b','#829356','#627b40'][j%4];
  g.beginPath();g.moveTo(bx-2,by);g.quadraticCurveTo(bx+lean,by-h*.7,bx+lean,by-h);g.quadraticCurveTo(bx+2,by-h*.5,bx+2,by);g.fill();
 }
 const gt=new T.CanvasTexture(gc);gt.colorSpace=T.SRGBColorSpace;
 const gm=new T.SpriteMaterial({map:gt,transparent:true,alphaTest:.35,depthWrite:false});
 for(let j=0;j<650;j++){
  const x=-71+rnd()*139,z=-77+rnd()*154;
  if(paved.some(s=>Math.abs(x-s.x)<s.w/2+.3&&Math.abs(z-s.z)<s.d/2+.3) || solids.some(s=>Math.abs(x-s.x)<s.w/2+.5&&Math.abs(z-s.z)<s.d/2+.5))continue;
  // Keep the driveways and main footpath clear.
  if([-48,-9,30].some(a=>Math.abs(x-a)<3&&z<0&&z>-24))continue;
  const sp=new T.Sprite(gm);const h=.35+rnd()*.35;sp.position.set(x,h*.43,z);sp.scale.set(h,h,1);scene.add(sp);
 }
 // Low-resolution procedural grain gives the geometry an old-game surface.
 const texCanvas=document.createElement('canvas');texCanvas.width=64;texCanvas.height=64;const ctx=texCanvas.getContext('2d');const img=ctx.createImageData(64,64);
 for(let k=0;k<img.data.length;k+=4){let v=195+Math.floor(rnd()*55);img.data[k]=img.data[k+1]=img.data[k+2]=v;img.data[k+3]=255;}ctx.putImageData(img,0,0);
 const tex=new T.CanvasTexture(texCanvas);tex.magFilter=T.NearestFilter;tex.minFilter=T.NearestMipMapLinearFilter;tex.colorSpace=T.SRGBColorSpace;
 const material=new T.MeshLambertMaterial({color:0xffffff,map:tex,flatShading:true});const dummy=new T.Object3D();
 for(const {geo,items} of batches.values()){let m=new T.InstancedMesh(geo,material,items.length);items.forEach((v,i)=>{dummy.position.set(v.x,v.y,v.z);dummy.scale.set(v.w,v.h,v.d);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);m.setColorAt(i,new T.Color(v.c));});m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;scene.add(m);}
 return {solids,targets,footpaths};
}
