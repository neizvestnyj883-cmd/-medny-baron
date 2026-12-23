import * as T from 'https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js';
export function buildWorld(scene){
 const solids=[],targets=[],footpaths=[],parkingSpots=[],fuelSpots=[],batches=new Map();
 const cube=new T.BoxGeometry(1,1,1),crown=new T.IcosahedronGeometry(1,0);
 let seed=3417;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const road=0x42474a,walk=0x929087,curb=0xb1a99a,grass=0x68764d,soil=0x68533c,iron=0x4e5755,wood=0x876548;
 function put(geo,x,y,z,w,h,d,c,solid=false){let key=geo.uuid;if(!batches.has(key))batches.set(key,{geo,items:[]});batches.get(key).items.push({x,y,z,w,h,d,c});if(solid)solids.push({x,z,w,d});}
 const box=(x,y,z,w,h,d,c,s=false)=>put(cube,x,y,z,w,h,d,c,s);
 const paved=[];
 function slab(x,z,w,d,c,y=.035){box(x,y,z,w,.06,d,c);paved.push({x,z,w,d});}
 // Four equal districts on a compact 180 x 180 play area. A narrow green seam
 // separates the districts; two independent, parallel streets never cross.
 box(0,-.25,0,180,.4,180,grass);
 function roadSegment(x,z,w,d){slab(x,z,w,d,road,.045);for(const side of [-1,1])slab(x,z+side*(d/2+.8),w,1.1,walk,.04);for(let a=x-w/2+3;a<x+w/2-2;a+=7)slab(a,z,1.8,.12,0xc3b995,.08);}
 roadSegment(-47,-12,72,7); roadSegment(47,-12,72,7);
 function tree(x,z,s=1){
  const hit=solids.some(o=>Math.abs(x-o.x)<o.w/2+1.1*s&&Math.abs(z-o.z)<o.d/2+1.1*s)||paved.some(o=>Math.abs(x-o.x)<o.w/2+.7&&Math.abs(z-o.z)<o.d/2+.7);
  if(hit)return;box(x,1.1*s,z,.28*s,2.2*s,.28*s,wood,true);put(crown,x,3*s,z,1.65*s,1.8*s,1.65*s,0x506b3c);
 }
 function bush(x,z){if(solids.some(o=>Math.abs(x-o.x)<o.w/2+.5&&Math.abs(z-o.z)<o.d/2+.5))return;put(crown,x,.48,z,.65,.55,.65,0x587441);}
 function lamp(x,z){box(x,2,z,.13,4,.13,iron,true);box(x+.28,3.95,z,.7,.13,.34,0xccc1a1);}
 function bench(x,z){targets.push({x,z,type:'bench'});box(x,.52,z,1.7,.15,.55,wood,true);box(x,.86,z+.23,1.7,.5,.12,wood);for(const a of [-.6,.6])box(x+a,.25,z,.12,.5,.45,iron);}
 function path(x,z,tx,tz,density=.06){
  if(Math.abs(tx-x)>.1){slab((x+tx)/2,z,Math.abs(tx-x)+1.2,1.25,0x9a927f,.012);footpaths.push({x,z,tx,tz:z,density});}
  if(Math.abs(tz-z)>.1){slab(tx,(z+tz)/2,1.25,Math.abs(tz-z)+1.2,0x9a927f,.014);footpaths.push({x:tx,z,tx,tz,density});}
 }
 function house(x,z,w,d,c,storeys=5){
  const h=storeys*2.85;box(x,h/2,z,w,h,d,c,true);box(x,h+.12,z,w+.4,.3,d+.4,0x555954);
  for(let f=0;f<storeys;f++){const y=1.65+f*2.85;for(const side of [-1,1]){
   box(x,y-1.22,z+side*(d/2+.03),w,.08,.07,0x85857c);
   for(let a=-w/2+1.4;a<w/2-.6;a+=2.8){box(x+a,y,z+side*(d/2+.05),1.35,1.3,.1,0x394b51);box(x+a,y-.7,z+side*(d/2+.14),1.6,.12,.3,0xb0a99a);}
  }}
 }
 function garage(x,z){box(x,1.25,z,2.8,2.5,4,0x777a70,true);box(x,2.55,z,3,.18,4.2,0x555a54);box(x,1.15,z+2.03,2.35,2.1,.1,0x505c5b);for(let y=.4;y<2.1;y+=.4)box(x,y,z+2.1,2.3,.035,.04,0x737d76);}
 function shop(x,z,w=6,d=4.5,c=0x897b64){box(x,1.6,z,w,3.2,d,c,true);box(x,3.3,z,w+.5,.25,d+.5,0x555b56);box(x,1.5,z+d/2+.06,w*.7,1.6,.1,0x40545b);}
 function bin(x,z,chance=0,scale=1){box(x,.6*scale,z,1.25*scale,1.2*scale,.8*scale,0x405e4e,true);box(x,1.24*scale,z,1.35*scale,.12*scale,.9*scale,0x30483b);targets.push({x,z,type:'bin',searched:false,spawnChance:chance});}
 function car(x,z,c=0x68757b){box(x,.48,z,1.7,.65,3.7,c,true);box(x,1.02,z-.15,1.45,.65,1.9,c);for(const a of [-.85,.85])for(const b of [-1.15,1.15])box(x+a,.3,z+b,.18,.5,.6,0x292d2c);}
 function fence(x,z,w,d){
  // Solid fence rails are split into short collider segments; the front has a gate opening.
  const rail=(cx,cz,rw,rd)=>{box(cx,.65,cz,rw,1.3,rd,0x806344,true);box(cx,.9,cz,rw,.12,rd,0x98734e);};
  rail(x,z-d/2,w,.14);rail(x-w/2,z,.14,d);rail(x+w/2,z,.14,d);
  const front=z+d/2,gate=2.4;rail(x-(gate/2+w/2)/2,front,(w-gate)/2,.14);rail(x+(gate/2+w/2)/2,front,(w-gate)/2,.14);
  for(let a=-w/2;a<=w/2;a+=1.8){box(x+a,.65,z-d/2,.14,1.3,.14,0x806344,true);box(x+a,.65,front,.14,1.3,.14,0x806344,true);}
  for(let a=-d/2;a<=d/2;a+=1.8){box(x-w/2,.65,z+a,.14,1.3,.14,0x806344,true);box(x+w/2,.65,z+a,.14,1.3,.14,0x806344,true);}
 }
 function garden(x,z){slab(x,z,9,7,soil,.08);for(let a=-3;a<=3;a+=2){box(x+a,.14,z,1.1,.15,5,0x574632);for(let b=-2;b<=2;b+=2)bush(x+a,z+b);}}
 function hill(x,z,s=1,c=0x728451){put(crown,x,.2,z,12*s,7*s,11*s,c);}

 // QUADRANT 1: shopping centre, car park and a landscaped public park.
 // North edge is a low rolling hill ridge.
 box(-49,3.2,-59,37,6.4,17,0xb4a58c,true);box(-49,6.55,-59,37.6,.3,17.6,0x777d76);
 // Broad glazed mall frontage, mullions and a recessed entrance.
 box(-49,3.15,-50.38,32,3.9,.12,0x38545c);for(let wx=-64;wx<=-34;wx+=5)box(wx,3.15,-50.25,.16,3.9,.18,0xc3b9a2);
 box(-49,1.1,-50.18,4.2,2.1,.18,0x4c6061);box(-49,2.25,-50.05,4.5,.16,.22,0xc9c0ad);
 box(-49,5.55,-50.15,33,.28,.22,0xd4c9b3);
 // Mall storefronts: pharmacy and general store are separate interaction points.
 // Two interior retail bays with separate glazed doors and signboards.
 box(-62,1.35,-51.1,9,2.7,5.2,0x8caaa0);box(-62,1.55,-48.42,7,1.65,.12,0x38545c);box(-62,3.25,-48.3,7,.45,.2,0x287a58);targets.push({x:-62,z:-46,type:'pharmacy'});
 box(-49,1.35,-51.1,9,2.7,5.2,0x697b89);box(-49,1.55,-48.42,7,1.65,.12,0x38545c);box(-49,3.25,-48.3,7,.45,.2,0x9b704d);targets.push({x:-49,z:-46,type:'beerstore'});
 box(-36,1.35,-51.1,9,2.7,5.2,0x8b806d);box(-36,1.55,-48.42,7,1.65,.12,0x38545c);box(-36,3.25,-48.3,7,.45,.2,0x8b654b);targets.push({x:-36,z:-46,type:'clothesstore'});
 // Parking apron with marked bays and parked cars, kept clear of the entrance.
 slab(-49,-31,47,18,0x777b78,.035);for(let i=0;i<8;i++){const px=-69+i*5.7;box(px,.075,-31, .12,.025,15,0xd1c7a8);if(i%2===1)parkingSpots.push({x:px+1.4,z:-30,kind:'mall'});if(i%2===0)car(px+1.4,-30,i%4===0?0x8b7770:0x69757a);}
 // Busy pedestrian frontage between the mall, parking and park.
 path(-73,-42,-25,-42,.38);path(-24,-42,-24,-29,.24);path(-29,-42,-29,-39,.32);
 // Park: curved-looking orthogonal paths, benches, lamps, sculpture and trees.
 slab(-16,-54,36,37,0x68764d,.02);path(-31,-39,-4,-39,.34);path(-31,-39,-31,-69,.34);path(-31,-69,-4,-69,.34);path(-4,-69,-4,-39,.34);path(-18,-39,-18,-69,.34);
 for(const [a,b] of [[-30,-47],[-6,-47],[-30,-62],[-6,-62],[-18,-54]])bench(a,b);
 for(const [a,b] of [[-34,-43],[-2,-43],[-34,-65],[-2,-65],[-75,-40],[-24,-38],[-10,-73],[14,-46],[84,-46],[-78,54],[-23,58],[11,14],[79,14],[12,72],[78,72]])lamp(a,b);
 // Small decorative statue on a plinth.
 box(-18,.5,-54,2.4,1,2.4,0x8c887c);put(crown,-18,2.15,-54,1.1,2.5,1.1,0x777b78);
 for(const [a,b] of [[-34,-37],[-2,-37],[-35,-73],[-1,-73],[-25,-54],[-10,-54]])tree(a,b,.95);
 // Low-density small litter bins only in the mall district.
 for(const [a,b] of [[-72,-40],[-24,-37],[-7,-55],[-27,-72]])bin(a,b,0,.68);

 // QUADRANT 2: one large garage cooperative, petrol station and one dump.
 // Sixteen garages in two straight rows, with a shared access apron.
 for(let row=0;row<2;row++)for(let i=0;i<8;i++)garage(18+i*7.2,-65+row*8);
 slab(44,-48,66,5,road,.035);for(let i=0;i<10;i++)parkingSpots.push({x:18+i*5.7,z:-42,kind:'garage'});
 // Petrol station forecourt and canopy, separated from garage doors.
 slab(20,-25,27,22,0x777b78,.035);box(20,4,-25,20,.35,12,0xddd0ad);for(const a of [13,27])box(a,2,-25,.35,4,.35,iron);
 shop(20,-34,9,6,0x9a9d8b);
 for(const a of [13,18,23]){box(a,.8,-20,1.1,1.6,1.1,0xb4b3a5,true);box(a,1.7,-20,.5,.15,.5,0x536d78);fuelSpots.push({x:a,z:-16.5});}
 // Open industrial dump: a few oversized roll-off containers, no perimeter fence.
 slab(62,-20,29,25,0x807b68,.035);
 function skip(x,z,c=0x58645e){box(x,.95,z,7,1.9,3.1,c,true);box(x,1.92,z,7.2,.16,3.3,0x343d39);for(const a of [-2.7,2.7])box(x+a,.65,z+1.58,.18,1.25,.12,0x303a36);}
 skip(52,-27,0x58645e);skip(63,-27,0x6a6555);skip(74,-27,0x4f605b);skip(57,-13,0x68665a);
 for(let i=0;i<4;i++){const px=50+(i%2)*13,pz=-7+Math.floor(i/2)*5;box(px,.55,pz,3.5,1.1,2.4,0x756d58);}
 // Sparse scrub and hill boundary along the northern edge.
 for(let x=14;x<87;x+=12)hill(x,-86,.8+rnd()*.35,0x6d804e);
 for(const [a,b] of [[14,-42],[84,-43],[85,-70],[13,-75]])tree(a,b,.9);

 // QUADRANT 3: familiar apartment courtyard, garden, benches, a few garages and parking.
 house(-50,35,29,11,0xa9a397,5);house(-76,48,15,10,0x99978f,4);house(-27,37,15,10,0xb0a99b,4);house(-49,69,22,10,0x9e9d95,4);
 slab(-50,54,36,20,0x777b78,.035);for(let i=0;i<5;i++)car(-63+i*6.2,54,i%2?0x69757a:0x887b6d);slab(-76,62,15,9,0x777b78,.035);slab(-27,52,15,9,0x777b78,.035);
 garden(-68,69);path(-50,45,-50,69,.055);path(-50,62,-29,62,.055);
 bench(-63,47);bench(-35,47);lamp(-31,57);
 for(let i=0;i<4;i++)garage(-20+i*4.2,45);
 for(const [a,b] of [[-75,44],[-28,70],[-77,77],[-23,29]])tree(a,b,.9);
 for(const [a,b] of [[-65,43],[-30,67],[-48,78]])bin(a,b,0);
 // River boundary and grassy bank; water lies beyond the playable bank.
 slab(-48,87,84,12,0x426e78,.03);slab(-48,80,84,2,0x85805b,.07);
 for(let x=-88;x< -5;x+=5){slab(x,86+rnd()*2,2.5,.12,0x72939a,.09);if(rnd()>.45)tree(x,77,.75);}

 // QUADRANT 4: remote old private sector, fenced gardens, shed spawn and scrap buyer.
 function cottage(x,z,c){box(x,1.65,z,9,3.3,7,c,true);box(x,3.4,z,9.5,.3,7.5,0x6e5140);box(x,1.05,z-3.58,1.2,2.1,.15,wood);for(const dx of [-2.7,2.7])box(x+dx,1.8,z-3.58,1.3,1.2,.15,0x52646b);}
 cottage(20,25,0xb6a17f);cottage(43,25,0xa8967d);cottage(67,25,0xb5aa91);
 cottage(20,54,0xb0a080);cottage(46,54,0xa8967d);cottage(70,54,0xb5aa91);cottage(31,82,0xa8967d);
 // Each house gets its own fenced plot, with a deliberate gate gap at the front.
 fence(20,25,16,15);fence(43,25,16,15);fence(67,25,16,15);fence(20,54,16,15);fence(46,54,16,15);fence(70,54,16,15);fence(31,82,16,15);
 garden(20,37);garden(45,37);garden(67,38);garden(24,66);garden(70,66);
 // Spawn shed and clear footpath from it to the private-sector lane.
 box(35,1.3,72,4,2.6,4,wood,true);box(35,2.7,72,4.4,.2,4.4,0x615849);path(35,58,35,68,.025);path(35,58,62,58,.025);
 shop(69,58,8,6,0x897b64);targets.push({x:69,z:61.3,type:'buyer'});
 // A quiet local path, not another road. Low pedestrian density in this district.
 path(12,14,78,14,.025);path(12,14,12,72,.025);path(12,72,78,72,.025);path(78,14,78,72,.025);
 for(const [a,b] of [[12,22],[31,17],[57,17],[79,35],[12,51],[57,70],[79,70]])tree(a,b,.9);
 // No refuse bins in the private-house plots.
 // East edge opens into a broad, nearly endless-looking field.
 for(let x=86;x<91;x+=2)for(let z=8;z<89;z+=8){put(crown,x,.05,z,5,1.1,7,0x71834d);}
 for(let x=10;x<88;x+=9){for(const z of [8,88]){if(rnd()>.45)tree(x,z,.8);}}

 // Hard map boundary and soft landscape transitions.
 for(let x=-90;x<=90;x+=12){hill(x,-94,.8,0x728451);}
 solids.push({x:-92,z:0,w:2,d:184},{x:92,z:0,w:2,d:184},{x:0,z:-96,w:184,d:2},{x:0,z:96,w:184,d:2});
 // Ground cover only in genuinely free grass cells, never on lots, roads or paths.
 const gc=document.createElement('canvas');gc.width=64;gc.height=64;const g=gc.getContext('2d');
 for(let j=0;j<28;j++){const bx=12+rnd()*40,by=58+rnd()*5,h=12+rnd()*34,lean=(rnd()-.5)*25;g.fillStyle=['#536b38','#71844b','#829356','#627b40'][j%4];g.beginPath();g.moveTo(bx-2,by);g.quadraticCurveTo(bx+lean,by-h*.7,bx+lean,by-h);g.quadraticCurveTo(bx+2,by-h*.5,bx+2,by);g.fill();}
 const gt=new T.CanvasTexture(gc);gt.colorSpace=T.SRGBColorSpace;const gm=new T.SpriteMaterial({map:gt,transparent:true,alphaTest:.35,depthWrite:false});
 for(let j=0;j<110;j++){const bx=-88+rnd()*176,bz=-88+rnd()*176;if(!paved.some(s=>Math.abs(bx-s.x)<s.w/2+1&&Math.abs(bz-s.z)<s.d/2+1)&&!solids.some(s=>Math.abs(bx-s.x)<s.w/2+1&&Math.abs(bz-s.z)<s.d/2+1))bush(bx,bz);}
 for(let j=0;j<680;j++){const x=-88+rnd()*176,z=-88+rnd()*176;if(paved.some(s=>Math.abs(x-s.x)<s.w/2+.4&&Math.abs(z-s.z)<s.d/2+.4)||solids.some(s=>Math.abs(x-s.x)<s.w/2+.6&&Math.abs(z-s.z)<s.d/2+.6))continue;const sp=new T.Sprite(gm),h=.3+rnd()*.3;sp.position.set(x,h*.43,z);sp.scale.set(h,h,1);scene.add(sp);}
 // Old-game grain texture, retaining the original warm, muted palette.
 const tc=document.createElement('canvas');tc.width=64;tc.height=64;const ctx=tc.getContext('2d'),img=ctx.createImageData(64,64);for(let k=0;k<img.data.length;k+=4){const v=195+Math.floor(rnd()*55);img.data[k]=img.data[k+1]=img.data[k+2]=v;img.data[k+3]=255;}ctx.putImageData(img,0,0);
 const tex=new T.CanvasTexture(tc);tex.magFilter=T.NearestFilter;tex.minFilter=T.NearestMipMapLinearFilter;tex.colorSpace=T.SRGBColorSpace;const material=new T.MeshLambertMaterial({color:0xffffff,map:tex,flatShading:true}),dummy=new T.Object3D();
 for(const {geo,items} of batches.values()){const m=new T.InstancedMesh(geo,material,items.length);items.forEach((v,i)=>{dummy.position.set(v.x,v.y,v.z);dummy.scale.set(v.w,v.h,v.d);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);m.setColorAt(i,new T.Color(v.c));});m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;scene.add(m);}
 return {solids,targets,footpaths,parkingSpots,fuelSpots};
}
