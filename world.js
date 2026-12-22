import * as T from 'https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js';
export function buildWorld(scene){
 const solids=[],targets=[],batches=new Map();
 const cube=new T.BoxGeometry(1,1,1), crown=new T.IcosahedronGeometry(1,1);
 let seed=3417;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const road=0x42474a,walk=0x929087,curb=0xb1a99a,grass=0x68764d,soil=0x68533c,iron=0x4e5755,wood=0x876548;
 function put(geo,x,y,z,w,h,d,c,solid=false){let key=geo.uuid;if(!batches.has(key))batches.set(key,{geo,items:[]});batches.get(key).items.push({x,y,z,w,h,d,c});if(solid)solids.push({x,z,w,d});}
 const box=(x,y,z,w,h,d,c,s=false)=>put(cube,x,y,z,w,h,d,c,s);
 const slab=(x,z,w,d,c,y=.035)=>box(x,y,z,w,.06,d,c);
 // The entire world is bounded; streets only occupy the central cross and park ring.
 box(0,-.25,0,220,.4,220,grass);
 for(const sign of [-1,1]){
  slab(0,sign*38,8,56,road,0);slab(sign*38,0,56,8,road,0);
  slab(sign*10,0,4,24,road,0);slab(0,sign*10,16,4,road,0);
 }
 // Park in the middle of the junction, surrounded by the carriageway.
 slab(0,0,16,16,walk,.07);slab(0,0,12,12,grass,.12);
 function tree(x,z,scale=1){box(x,1.1*scale,z,.28*scale,2.2*scale,.28*scale,wood,true);put(crown,x,3*scale,z,1.65*scale,1.8*scale,1.65*scale,0x506b3c);}
 function bush(x,z){put(crown,x,.48,z,.65,.55,.65,0x587441);solids.push({x,z,w:.8,d:.8});}
 function lamp(x,z){box(x,2,z,.13,4,.13,iron);solids.push({x,z,w:.25,d:.25});box(x+.28,3.95,z,.7,.13,.34,0xccc1a1);}
 function bench(x,z){box(x,.52,z,1.7,.15,.55,wood,true);box(x,.86,z+.23,1.7,.5,.12,wood);for(const a of [-.6,.6])box(x+a,.25,z,.12,.5,.45,iron);}
 for(const x of [-4,4])for(const z of [-4,4])tree(x,z,.8);
 bench(0,-6.8);bench(0,6.8);lamp(-7,0);lamp(7,0);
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
  if(Math.abs(tx-x)>.1)slab((x+tx)/2,z,Math.abs(tx-x)+1.4,1.4,0x8c8777,.005);
  if(Math.abs(tz-z)>.1)slab(tx,(z+tz)/2,1.4,Math.abs(tz-z)+1.4,0x8c8777,.008);
 }
 function garage(x,z){box(x,1.25,z,2.8,2.5,4,0x777a70,true);box(x,2.55,z,3,.18,4.2,0x555a54);box(x,1.15,z+2.03,2.35,2.1,.1,0x505c5b);for(let y=.4;y<2.1;y+=.4)box(x,y,z+2.1,2.3,.035,.04,0x737d76);}
 function shop(x,z,c){box(x,1.6,z,6,3.2,4.5,c,true);box(x,3.3,z,6.5,.25,5,0x555b56);box(x,1.5,z+2.3,4.5,1.6,.1,0x40545b);box(x,2.8,z+2.35,5,.45,.12,0x9b7751);}
 function play(x,z){slab(x,z,8,7,0xa18b69,.08);for(const a of [-1.8,1.8])box(x+a,1.05,z,.14,2.1,.14,wood);box(x,2.1,z,3.8,.16,.16,wood);for(const a of [-.7,.7]){box(x+a,1.25,z,.05,1.5,.05,iron);box(x+a,.5,z,.6,.12,.4,0x607e88);}box(x+2,.25,z+2,1.8,.5,1.8,wood);}
 function garden(x,z){slab(x,z,7,6,soil,.08);for(let a=-2;a<=2;a+=2){box(x+a,.14,z,1.2,.15,4,0x574632);for(let b=-1.5;b<=1.5;b+=1.5)bush(x+a,z+b);} }
 function bin(x,z){box(x,.6,z,1.6,1.2,.9,0x405e4e,true);box(x,1.24,z,1.7,.12,1,0x30483b);targets.push({x,z});}
 function car(x,z,c){box(x,.48,z,1.7,.65,3.7,c,true);box(x,1.02,z-.15,1.45,.65,1.9,c);box(x,1.12,z+.82,1.3,.42,.08,0x394c54);box(x,1.12,z-1.12,1.3,.42,.08,0x394c54);for(const a of [-.85,.85])for(const b of [-1.15,1.15])box(x+a,.3,z+b,.18,.5,.6,0x292d2c);}
 const colors=[0xa9a397,0xb2a58e,0x999e94,0xb0a59b];
 let i=0;
 for(const sx of [-1,1])for(const sz of [-1,1]){
  // Four asymmetrical blocks, with no perimeter roads.
  const X=v=>sx*v,Z=v=>sz*v;
  // Sidewalk strips on the block side of the main roads.
  slab(X(5.2),Z(37),2,54,walk);slab(X(37),Z(5.2),54,2,walk);
  house(X(32),Z(54),25,9,colors[i]);house(X(54),Z(34),10,23,colors[(i+1)%4]);
  house(X(18),Z(14),16,8,colors[(i+2)%4]);
  // A central yard with paths to amenities; garages at the far end.
  path(X(30),Z(8),X(30),Z(46));path(X(30),Z(29),X(44),Z(29));
  path(X(30),Z(38),X(15),Z(38));
  for(let j=0;j<4;j++)garage(X(10+j*3.1),Z(43));
  if(i<2){play(X(18),Z(29));path(X(30),Z(29),X(22),Z(29));shop(X(42),Z(16),0x9d8b72);path(X(30),Z(20),X(42),Z(20));}
  else{garden(X(18),Z(29));path(X(30),Z(29),X(22),Z(29));}
  // Roadside bins and parked cars on bays, not in the road.
  for(let j=0;j<2;j++){slab(X(6.6),Z(34+j*2),1.6,1.7,curb,.07);bin(X(6.6),Z(34+j*2));}
  for(let j=0;j<3;j++){slab(X(37+j*2.1),Z(7.5),1.9,4,walk,.07);car(X(37+j*2.1),Z(7.5),[0x646e72,0x866154,0x777a6d][j]);}
  for(const [a,b] of [[10,20],[10,34],[25,44],[39,37],[44,46],[46,23]])tree(X(a),Z(b),.8+rnd()*.35);
  for(const [a,b] of [[7,15],[7,28],[7,48],[20,7],[32,7],[47,7]])lamp(X(a),Z(b));
  bench(X(27),Z(32));bench(X(33),Z(42));
  // Sparse grass tufts in the courtyards, kept away from paths and buildings.
  for(let j=0;j<55;j++){let a=9+rnd()*37,b=21+rnd()*24;if(Math.abs(a-30)>2&&Math.abs(a-18)>5&&Math.abs(b-29)>5&&Math.abs(b-38)>2&&b<40){box(X(a),.12,Z(b),.08,.22,.12,0x77865a);}}
  i++;
 }
 // The northern and southern edges open onto a grassy hillside; river to the east.
 // Extra residential streets extend the existing district without a perimeter road.
 for(const sign of [-1,1]){
  const z=sign*78;
  slab(0,sign*72,7,26,road,0);
  for(const x of [-35,35]){
   slab(x,sign*72,62,5,road,0);
   house(x,sign*89,26,8,colors[sign>0?1:2]);
   path(x,sign*74,x,sign*84);
   for(let j=0;j<3;j++)garage(x-5+j*3.1,sign*79);
   for(let j=0;j<4;j++)tree(x-12+j*7,sign*83,.8+rnd()*.3);
   lamp(x+10,sign*75);bench(x-9,sign*76);
   bin(x+13,sign*75);car(x+9,sign*77,0x777d78);
  }
 }
 // River is a continuous strip with banks, not a road or a fence.
 slab(91,0,18,190,0x526d73,.02);
 for(let z=-92;z<94;z+=3){
  box(81,.12,z,1.6,.25,3,0x797d60);
  box(91,.07,z,3+rnd()*5,.025,.13,0x71898a);
  if(rnd()>.45)tree(77,z,.8+rnd()*.35);
 }
 // Large rolling green hills on the west, visually hiding the map edge.
 for(let z=-100;z<=100;z+=12){
  put(crown,-99,1,z,15,7+rnd()*5,15,0x64774b);
  if(rnd()>.3)tree(-85,z,1.1);
 }
 // Low hills beyond the northern and southern houses.
 for(let x=-90;x<=80;x+=15){for(const sign of [-1,1])
  put(crown,x,0,sign*106,15,5+rnd()*5,10,0x6a7c50);
 }
 // Invisible collision limits behind the natural banks and hills.
 solids.push({x:-91,z:0,w:4,d:220},{x:81,z:0,w:2,d:220},
  {x:0,z:-99,w:184,d:3},{x:0,z:99,w:184,d:3});
 // Ground cover: short, sparse grass blades, away from asphalt and buildings.
 for(let i=0;i<1800;i++){
  const x=(rnd()-.5)*156,z=(rnd()-.5)*190;
  if(Math.abs(x)<8||Math.abs(z)<8||Math.abs(z)>69&&Math.abs(z)<76)continue;
  if(solids.some(s=>Math.abs(x-s.x)<s.w/2+.2&&Math.abs(z-s.z)<s.d/2+.2))continue;
  if(Math.abs(x)<65&&Math.abs(z)<65&& (Math.abs(Math.abs(x)-30)<1.1||Math.abs(Math.abs(z)-29)<1.1))continue;
  box(x,.09,z,.045,.18+rnd()*.16,.07, rnd()>.5?0x71814f:0x82905c);
 }
 // Low-resolution procedural grain gives the geometry an old-game surface.
 const texCanvas=document.createElement('canvas');texCanvas.width=64;texCanvas.height=64;const ctx=texCanvas.getContext('2d');const img=ctx.createImageData(64,64);
 for(let k=0;k<img.data.length;k+=4){let v=185+Math.floor(rnd()*71);img.data[k]=img.data[k+1]=img.data[k+2]=v;img.data[k+3]=255;}ctx.putImageData(img,0,0);
 const tex=new T.CanvasTexture(texCanvas);tex.magFilter=T.NearestFilter;tex.minFilter=T.LinearMipMapLinearFilter;tex.colorSpace=T.SRGBColorSpace;
 const material=new T.MeshLambertMaterial({color:0xffffff,map:tex});const dummy=new T.Object3D();
 for(const {geo,items} of batches.values()){let m=new T.InstancedMesh(geo,material,items.length);items.forEach((v,i)=>{dummy.position.set(v.x,v.y,v.z);dummy.scale.set(v.w,v.h,v.d);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);m.setColorAt(i,new T.Color(v.c));});m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;scene.add(m);}
 return {solids,targets};
}
