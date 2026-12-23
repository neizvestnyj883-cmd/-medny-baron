import * as T from 'https://unpkg.com/three@0.160.1/build/three.module.js';
export function buildWorld(scene){
 const solids=[],targets=[],footpaths=[],parkingSpots=[],fuelSpots=[],batches=new Map();
 const cube=new T.BoxGeometry(1,1,1),crown=new T.IcosahedronGeometry(1,0);
 let seed=3417;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const road=0x42474a,walk=0x929087,curb=0xb1a99a,grass=0x68764d,soil=0x68533c,iron=0x4e5755,wood=0x876548;
 function put(geo,x,y,z,w,h,d,c,solid=false){let key=geo.uuid;if(!batches.has(key))batches.set(key,{geo,items:[]});batches.get(key).items.push({x,y,z,w,h,d,c});if(solid)solids.push({x,z,w,d});}
 const box=(x,y,z,w,h,d,c,s=false)=>put(cube,x,y,z,w,h,d,c,s);
 const paved=[],fieldPlants=[];
 function slab(x,z,w,d,c,y=.035){box(x,y,z,w,.06,d,c);paved.push({x,z,w,d});}
 // Four equal districts on a compact 180 x 180 play area. A narrow green seam
 // separates the districts; two independent, parallel streets never cross.
 box(0,-.25,0,200,.4,200,grass);
 function roadSegment(x,z,w,d){slab(x,z,w,d,road,.045);for(const side of [-1,1])slab(x,z+side*(d/2+.8),w,1.1,walk,.04);for(let a=x-w/2+3;a<x+w/2-2;a+=7)slab(a,z,1.8,.12,0xc3b995,.08);}
 // One uninterrupted east-west arterial road connects the mall, district lanes and petrol station.
 roadSegment(0,-12,166,7);
 function tree(x,z,s=1){
  const hit=solids.some(o=>Math.abs(x-o.x)<o.w/2+1.1*s&&Math.abs(z-o.z)<o.d/2+1.1*s)||paved.some(o=>Math.abs(x-o.x)<o.w/2+.7&&Math.abs(z-o.z)<o.d/2+.7);
  if(hit)return;box(x,1.1*s,z,.28*s,2.2*s,.28*s,wood,true);put(crown,x,3*s,z,1.65*s,1.8*s,1.65*s,0x506b3c);
 }
 function bush(x,z){if(solids.some(o=>Math.abs(x-o.x)<o.w/2+.5&&Math.abs(z-o.z)<o.d/2+.5)||fieldPlants.some(o=>Math.abs(x-o.x)<o.w/2+1&&Math.abs(z-o.z)<o.d/2+1))return;put(crown,x,.48,z,.65,.55,.65,0x587441);}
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
 function garage(x,z,searchable=false){box(x,1.25,z,2.8,2.5,4,0x777a70,true);if(searchable)targets.push({x,z:z+3.25,type:'garage',searched:false});box(x,2.55,z,3,.18,4.2,0x555a54);box(x,1.15,z+2.03,2.35,2.1,.1,0x505c5b);for(let y=.4;y<2.1;y+=.4)box(x,y,z+2.1,2.3,.035,.04,0x737d76);}
 function shop(x,z,w=6,d=4.5,c=0x897b64){
  // Walk-in shop shell: rear and side walls are solid, the front has a real doorway.
  box(x-w/2+.09,1.6,z,.18,3.2,d,c,true);box(x+w/2-.09,1.6,z,.18,3.2,d,c,true);
  box(x,1.6,z-d/2,w,3.2,.18,c,true);
  box(x-w*.34,1.6,z+d/2,w*.32,3.2,.18,c,true);box(x+w*.34,1.6,z+d/2,w*.32,3.2,.18,c,true);
  box(x,3.3,z,w+.5,.25,d+.5,0x555b56);
  box(x,1.0,z-d*.18,w*.58,.9,.72,0x806344,true);
  box(x,1.48,z-d*.18,w*.6,.08,.76,0xb9a17c);
  box(x-w*.25,1.55,z+d/2-.15,w*.18,1.9,.08,0x40545b);box(x+w*.25,1.55,z+d/2-.15,w*.18,1.9,.08,0x40545b);
 }
 function bin(x,z,chance=0,scale=1){box(x,.6*scale,z,1.25*scale,1.2*scale,.8*scale,0x405e4e,true);box(x,1.24*scale,z,1.35*scale,.12*scale,.9*scale,0x30483b);targets.push({x,z,type:scale<.8?'smallbin':'bin',searched:false,spawnChance:chance});}
 function car(x,z,c=0x68757b){box(x,.48,z,1.7,.65,3.7,c,true);box(x,1.02,z-.15,1.45,.65,1.9,c);for(const a of [-.85,.85])for(const b of [-1.15,1.15])box(x+a,.3,z+b,.18,.5,.6,0x292d2c);}
 function fence(x,z,w,d){
  // Solid fence rails are split into short collider segments; the front has a gate opening.
  const rail=(cx,cz,rw,rd)=>{box(cx,.65,cz,rw,1.3,rd,0x806344,true);solids[solids.length-1].npcPass=true;box(cx,.9,cz,rw,.12,rd,0x98734e);};
  rail(x,z-d/2,w,.14);rail(x-w/2,z,.14,d);rail(x+w/2,z,.14,d);
  const front=z+d/2,gate=2.4;rail(x-(gate/2+w/2)/2,front,(w-gate)/2,.14);rail(x+(gate/2+w/2)/2,front,(w-gate)/2,.14);
  for(let a=-w/2;a<=w/2;a+=1.8){
   box(x+a,.65,z-d/2,.14,1.3,.14,0x806344);
   if(Math.abs(a)>gate/2+.2)box(x+a,.65,front,.14,1.3,.14,0x806344);
  }
  for(const a of [-gate/2,gate/2])box(x+a,.65,front,.14,1.3,.14,0x806344);
  for(let a=-d/2;a<=d/2;a+=1.8){box(x-w/2,.65,z+a,.14,1.3,.14,0x806344);box(x+w/2,.65,z+a,.14,1.3,.14,0x806344);}
 }
 function garden(x,z){slab(x,z,9,7,soil,.08);for(let a=-3;a<=3;a+=2){for(let b=-2;b<=2;b+=2)bush(x+a,z+b);box(x+a,.14,z,1.1,.15,5,0x574632,true);}}
 function hill(x,z,s=1,c=0x728451){put(crown,x,.2,z,12*s,7*s,11*s,c);}

 // QUADRANT 1: shopping centre, car park and a landscaped public park.
 // North edge is a low rolling hill ridge.
 // The mall is built as a walkable shell rather than one opaque block. The
 // former solid block hid all three storefronts and made their entrances fake.
 const mallLeft=-67.5,mallRight=-30.5,mallFront=-50.5,mallBack=-67.5;
 slab(-49,-59,37,17,0x8c877b,.045);
 // Rear and side walls.
 box(-49,3.2,mallBack,37,6.4,.28,0xb4a58c,true);
 box(mallLeft,3.2,-59,.28,6.4,17,0xb4a58c,true);
 box(mallRight,3.2,-59,.28,6.4,17,0xb4a58c,true);
 // Front facade is split into solid piers and glazed retail bays. Door gaps
 // remain physically open so the player can enter each shop.
 const piers=[[-67.36,-66.55],[-57.45,-53.55],[-44.45,-40.55],[-31.45,-30.64]];
 for(const [a,b] of piers)box((a+b)/2,3.2,mallFront,(b-a),6.4,.28,0xb4a58c,true);
 // Roof is visual only, not a blocking collider.
 box(-49,6.48,-59,37.5,.28,17.5,0x777d76);
 // Three distinct retail bays, with display glazing, open doors and signs.
 const bays=[
  {x:-62,type:'pharmacy',wall:0x8caaa0,sign:0x287a58},
  {x:-49,type:'beerstore',wall:0x697b89,sign:0x9b704d},
  {x:-36,type:'clothesstore',wall:0x8b806d,sign:0x8b654b}
 ];
 for(const b of bays){
  // Short side partitions and a rear wall define each unit without blocking it.
  box(b.x-4.45,1.55,-55.1,.18,3.1,8.8,b.wall,true);
  box(b.x+4.45,1.55,-55.1,.18,3.1,8.8,b.wall,true);
  box(b.x,1.55,-59.45,9,3.1,.18,b.wall,true);
  // Glass display panels flank a central 2.2 m entrance.
  box(b.x-3.1,1.55,-50.62,2.7,2.5,.12,0x38545c,true);
  box(b.x+3.1,1.55,-50.62,2.7,2.5,.12,0x38545c,true);
  box(b.x,2.95,-50.55,7.2,.42,.28,b.sign);
  box(b.x,3.45,-50.3,7.5,.12,.24,0xd4c9b3);
  const labelCanvas=document.createElement('canvas');labelCanvas.width=256;labelCanvas.height=64;
  const labelCtx=labelCanvas.getContext('2d');labelCtx.fillStyle='#252d30';labelCtx.fillRect(0,0,256,64);
  labelCtx.fillStyle='#f3ead7';labelCtx.font='bold 27px sans-serif';labelCtx.textAlign='center';labelCtx.textBaseline='middle';
  labelCtx.fillText(b.type==='pharmacy'?'АПТЕКА':b.type==='beerstore'?'ПИВО · ЭНЕРГЕТИКИ':'ОДЕЖДА · БЕРЦЫ',128,33,246);
  const labelTexture=new T.CanvasTexture(labelCanvas);labelTexture.colorSpace=T.SRGBColorSpace;
  const label=new T.Mesh(new T.PlaneGeometry(4.2,1.05),new T.MeshBasicMaterial({map:labelTexture,side:T.DoubleSide,depthWrite:false}));
  label.position.set(b.x,3.45,-50.18);scene.add(label);
  // Counter inside each unit. The interaction point is behind the doorway, not outside the facade.
  box(b.x,1.0,-56.0,5.4,.95,1.0,0x806344,true);box(b.x,1.5,-56.0,5.55,.12,1.08,0xb9a17c);
  targets.push({x:b.x,z:-54.1,type:b.type});
 }
 // Parking apron with marked bays and parked cars, kept clear of the entrance.
 slab(-49,-31,47,18,0x777b78,.035);for(let i=0;i<8;i++){const px=-69+i*5.7;box(px,.075,-31, .12,.025,15,0xd1c7a8);if(i%2===1)parkingSpots.push({id:'mall-'+i,x:px+1.4,z:-30,kind:'mall'});if(i%2===0)car(px+1.4,-30,i%4===0?0x8b7770:0x69757a);}
 // Busy pedestrian frontage between the mall, parking and park.
 path(-73,-42,-25,-42,.38);path(-24,-42,-24,-29,.24);path(-29,-42,-29,-39,.32);
 // Park: curved-looking orthogonal paths, benches, lamps, sculpture and trees.
 slab(-16,-54,36,37,0x68764d,.02);path(-31,-39,-4,-39,.34);path(-29.5,-39,-29.5,-69,.34);path(-31,-69,-4,-69,.34);path(-4,-69,-4,-39,.34);path(-18,-39,-18,-69,.34);
 for(const [a,b] of [[-25,-47],[-6,-47],[-27,-62],[-6,-62],[-14,-54]])bench(a,b);
 for(const [a,b] of [[-34,-43],[-2,-43],[-34,-65],[-2,-65],[-75,-40],[-18,-35],[-10,-73],[14,-46],[84,-46],[-78,54],[-23,58],[8,10],[85,10],[8,78],[84,78]])lamp(a,b);
 // Small decorative statue on a plinth.
 box(-18,.5,-54,2.4,1,2.4,0x8c887c);put(crown,-18,2.15,-54,1.1,2.5,1.1,0x777b78);
 for(const [a,b] of [[-34,-37],[-2,-37],[-35,-73],[-1,-73],[-25,-54],[-10,-54]])tree(a,b,.95);
 // Low-density small litter bins only in the mall district.
 for(const [a,b] of [[-72,-40],[-21,-37],[-7,-55],[-27,-72]])bin(a,b,.28,.68);

 // QUADRANT 2: one large garage cooperative, petrol station and one dump.
 // Sixteen garages in two straight rows, with a shared access apron.
 for(let row=0;row<2;row++)for(let i=0;i<8;i++)garage(18+i*7.2,-65+row*8,row===0&&i<5);
 slab(44,-48,66,9,road,.035);for(let i=0;i<10;i++)parkingSpots.push({id:'gsk-'+i,x:18+i*5.7,z:-48,kind:'garage'});
 // Petrol station forecourt and canopy, separated from garage doors.
 slab(20,-25,27,16.5,0x777b78,.035);box(20,4,-25,20,.35,12,0xddd0ad);for(const a of [13,27])box(a,2,-25,.35,4,.35,iron);
 shop(20,-32.5,9,4,0x9a9d8b);
 targets.push({x:20,z:-32.1,type:'store'});
 for(const a of [13,18,23]){box(a,.8,-22,1.1,1.6,1.1,0xb4b3a5,true);box(a,1.7,-22,.5,.15,.5,0x536d78);fuelSpots.push({id:'fuel-'+a,x:a,z:-19.2,kind:'fuel'});}
 // Open industrial dump: a few oversized roll-off containers, no perimeter fence.
 slab(62,-27,29,18,0x807b68,.035);
 function skip(x,z,c=0x58645e){box(x,.95,z,7,1.9,3.1,c,true);box(x,1.92,z,7.2,.16,3.3,0x343d39);for(const a of [-2.7,2.7])box(x+a,.65,z+1.58,.18,1.25,.12,0x303a36);targets.push({x,z:z+2.25,type:'dumpbin',searched:false});}
 skip(52,-27,0x58645e);skip(63,-27,0x6a6555);skip(74,-27,0x4f605b);skip(57,-21.5,0x68665a);
 // Scrap piles stay inside the dump slab, south of the road and its sidewalks.
 for(const [px,pz] of [[50,-19.2],[63,-19.2],[72,-19.2]])box(px,.55,pz,3.5,1.1,2.4,0x756d58);
 // Sparse scrub and hill boundary along the northern edge.
 // Northern ridge is part of the map edge, not an obstacle inside the GSK district.
 for(const [a,b] of [[14,-42],[84,-43],[85,-70],[13,-75]])tree(a,b,.9);

 // QUADRANT 3: familiar apartment courtyard, garden, benches, a few garages and parking.
 house(-50,35,29,11,0xa9a397,5);house(-76,48,15,10,0x99978f,4);house(-27,37,15,10,0xb0a99b,4);house(-49,69,22,10,0x9e9d95,4);
 slab(-50,54,36,20,0x777b78,.035);for(let i=0;i<5;i++)car(-63+i*6.2,54,i%2?0x69757a:0x887b6d);slab(-76,62,15,9,0x777b78,.035);slab(-27,52,15,9,0x777b78,.035);
 garden(-68,69);path(-67,54,-67,62,.055);path(-67,62,-50,62,.055);path(-50,62,-29,62,.055);
 bench(-63,47);bench(-35,47);lamp(-31,57);
 for(let i=0;i<4;i++)garage(-20+i*4.2,45);
 for(const [a,b] of [[-75,44],[-28,70],[-77,77],[-23,29]])tree(a,b,.9);
 for(const [a,b] of [[-65,43],[-30,67],[-48,78]])bin(a,b,.28);
 // Southern map edge: a continuous river spans the full width of the world.
 // The bank is walkable; the water itself is a solid boundary.
 slab(0,93,196,10,0x426e78,.03);solids.push({x:0,z:93,w:196,d:10});
 slab(0,87.2,196,2.2,0x85805b,.07);
 for(let x=-96;x<=96;x+=5){slab(x,91.4+rnd()*1.2,2.5,.12,0x72939a,.09);}

 // QUADRANT 4: remote old private sector, fenced gardens, shed spawn and scrap buyer.
 function cottage(x,z,c){box(x,1.65,z,9,3.3,7,c,true);box(x,3.4,z,9.5,.3,7.5,0x6e5140);box(x,1.05,z-3.58,1.2,2.1,.15,wood);for(const dx of [-2.7,2.7])box(x+dx,1.8,z-3.58,1.3,1.2,.15,0x52646b);}
 cottage(20,25,0xb6a17f);cottage(43,25,0xa8967d);cottage(67,25,0xb5aa91);
 cottage(20,54,0xb0a080);cottage(46,54,0xa8967d);cottage(70,54,0xb5aa91);cottage(31,82,0xa8967d);
 // Each house gets its own fenced plot, with a deliberate gate gap at the front.
 fence(20,31,16,25);fence(43,31,16,25);fence(67,31,16,25);fence(20,60,16,25);fence(46,60,16,25);fence(70,60,16,25);
 garden(20,37);garden(45,37);garden(67,38);garden(23.5,66);garden(70,66);
 // Spawn shed and clear footpath from it to the private-sector lane.
 box(35,1.3,71.5,4,2.6,4,wood,true);box(35,2.7,71.5,4.4,.2,4.4,0x615849);targets.push({x:35,z:74.4,type:'shed',searched:false});path(35,58,35,68,.025);path(35,68,31.5,68,.025);path(31.5,68,31.5,75,.025);path(88,75,88,63,.025);path(88,63,84,63,.025);
 shop(83,58,8,6,0x897b64);targets.push({x:83,z:58.0,type:'buyer'});
 // A quiet local path, not another road. Low pedestrian density in this district.
 path(9.5,14,88,14,.025);path(9.5,14,9.5,75,.025);path(9.5,75,88,75,.025);path(88,14,88,63,.025);
 for(const [a,b] of [[12,22],[31,17],[57,17],[79,35],[12,51],[57,70],[79,70]])tree(a,b,.9);
 // No refuse bins in the private-house plots.
 // East edge opens into a broad field; the west edge has a separate meadow/woodland transition.
 for(let z=-86;z<=86;z+=8){
  for(const x of [92,-92]){
   const w=4.2,d=5.8;
   if(!paved.some(o=>Math.abs(x-o.x)<o.w/2+2.2&&Math.abs(z-o.z)<o.d/2+3)&&!solids.some(o=>Math.abs(x-o.x)<o.w/2+2.2&&Math.abs(z-o.z)<o.d/2+3)){
    put(crown,x,.05,z,w,1.1,d,x>0?0x71834d:0x62764a);fieldPlants.push({x,z,w,d});
   }
  }
 }
 for(let z=-82;z<=82;z+=11){if(rnd()>.35){tree(-94,z,.75);tree(94,z,.75);}}
 // North edge is a continuous rolling hill ridge. South is the river above.
 for(let x=-96;x<=96;x+=10)hill(x,-93,.62+rnd()*.18,0x728451);
 solids.push({x:0,z:-93,w:196,d:4});
 // Four-sided world boundary, outside the visible landscape transitions.
 solids.push({x:-101,z:0,w:2,d:204},{x:101,z:0,w:2,d:204},{x:0,z:-101,w:204,d:2},{x:0,z:101,w:204,d:2});
 // Ground cover only in genuinely free grass cells, never on lots, roads or paths.
 const gc=document.createElement('canvas');gc.width=64;gc.height=64;const g=gc.getContext('2d');
 for(let j=0;j<28;j++){const bx=12+rnd()*40,by=58+rnd()*5,h=12+rnd()*34,lean=(rnd()-.5)*25;g.fillStyle=['#536b38','#71844b','#829356','#627b40'][j%4];g.beginPath();g.moveTo(bx-2,by);g.quadraticCurveTo(bx+lean,by-h*.7,bx+lean,by-h);g.quadraticCurveTo(bx+2,by-h*.5,bx+2,by);g.fill();}
 const gt=new T.CanvasTexture(gc);gt.colorSpace=T.SRGBColorSpace;const gm=new T.SpriteMaterial({map:gt,transparent:true,alphaTest:.35,depthWrite:false});
 for(let j=0;j<180;j++){const bx=-88+rnd()*176,bz=-88+rnd()*176;if(!paved.some(s=>Math.abs(bx-s.x)<s.w/2+1&&Math.abs(bz-s.z)<s.d/2+1)&&!solids.some(s=>Math.abs(bx-s.x)<s.w/2+1&&Math.abs(bz-s.z)<s.d/2+1))bush(bx,bz);}
 for(let j=0;j<1450;j++){const x=-88+rnd()*176,z=-88+rnd()*176;if(paved.some(s=>Math.abs(x-s.x)<s.w/2+.4&&Math.abs(z-s.z)<s.d/2+.4)||solids.some(s=>Math.abs(x-s.x)<s.w/2+.6&&Math.abs(z-s.z)<s.d/2+.6)||fieldPlants.some(s=>Math.abs(x-s.x)<s.w/2+.6&&Math.abs(z-s.z)<s.d/2+.6))continue;const sp=new T.Sprite(gm),h=.3+rnd()*.3;sp.position.set(x,h*.43,z);sp.scale.set(h,h,1);scene.add(sp);}
 // Taller, coarse grass clumps, used sparingly along the meadow edges and empty verges.
 const lg=document.createElement('canvas');lg.width=64;lg.height=64;const lctx=lg.getContext('2d');
 for(let j=0;j<18;j++){const bx=14+rnd()*36,by=61,h=20+rnd()*35,lean=(rnd()-.5)*18;lctx.fillStyle=['#425c2f','#59743a','#718849','#829451'][j%4];lctx.beginPath();lctx.moveTo(bx-3,by);lctx.quadraticCurveTo(bx+lean,by-h*.55,bx+lean,by-h);lctx.quadraticCurveTo(bx+5,by-h*.45,bx+3,by);lctx.fill();}
 const ltex=new T.CanvasTexture(lg);ltex.colorSpace=T.SRGBColorSpace;const lmat=new T.SpriteMaterial({map:ltex,transparent:true,alphaTest:.3,depthWrite:false});
 for(let j=0;j<260;j++){const x=-94+rnd()*188,z=-88+rnd()*176;if(paved.some(s=>Math.abs(x-s.x)<s.w/2+.7&&Math.abs(z-s.z)<s.d/2+.7)||solids.some(s=>Math.abs(x-s.x)<s.w/2+.8&&Math.abs(z-s.z)<s.d/2+.8)||fieldPlants.some(s=>Math.abs(x-s.x)<s.w/2+.8&&Math.abs(z-s.z)<s.d/2+.8))continue;const sp=new T.Sprite(lmat),h=.65+rnd()*.45;sp.position.set(x,h*.45,z);sp.scale.set(h*.72,h,1);scene.add(sp);}
 // Old-game grain texture, retaining the original warm, muted palette.
 const tc=document.createElement('canvas');tc.width=64;tc.height=64;const ctx=tc.getContext('2d'),img=ctx.createImageData(64,64);for(let k=0;k<img.data.length;k+=4){const v=195+Math.floor(rnd()*55);img.data[k]=img.data[k+1]=img.data[k+2]=v;img.data[k+3]=255;}ctx.putImageData(img,0,0);
 const tex=new T.CanvasTexture(tc);tex.magFilter=T.NearestFilter;tex.minFilter=T.NearestMipmapLinearFilter;tex.colorSpace=T.SRGBColorSpace;const material=new T.MeshLambertMaterial({color:0xffffff,map:tex,flatShading:true}),dummy=new T.Object3D();
 for(const {geo,items} of batches.values()){const m=new T.InstancedMesh(geo,material,items.length);items.forEach((v,i)=>{dummy.position.set(v.x,v.y,v.z);dummy.scale.set(v.w,v.h,v.d);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);m.setColorAt(i,new T.Color(v.c));});m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;scene.add(m);}
 return {solids,targets,footpaths,parkingSpots,fuelSpots};
}
