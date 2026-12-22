import * as T from 'https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js';
import {buildWorld} from './world.js?v=054';
const canvas=document.querySelector('#scene'), joy=document.querySelector('#joy'), knob=joy.querySelector('i'), action=document.querySelector('#action'), hint=document.querySelector('#hint');
const scene=new T.Scene();scene.background=new T.Color(0xa6c6d9);scene.fog=new T.Fog(0xa6c6d9,65,145);
const camera=new T.PerspectiveCamera(72,innerWidth/innerHeight,.08,220);camera.rotation.order='YXZ';
const renderer=new T.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=false;renderer.shadowMap.type=T.PCFSoftShadowMap;
scene.add(new T.HemisphereLight(0xdcecff,0x77705e,1.7));const sun=new T.DirectionalLight(0xffe6bc,2.1);sun.position.set(-25,45,20);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-48,right:48,top:48,bottom:-48,near:1,far:120});sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.0005;scene.add(sun);
const {solids,targets}=buildWorld(scene);let x=-9,z=12,yaw=0,pitch=0,moveX=0,moveY=0,joyId=null,lookId=null,ox=0,oy=0,lx=0,ly=0;const keys=new Set();
function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)}addEventListener('resize',resize);
function stick(cx,cy){let dx=cx-ox,dy=cy-oy,n=Math.hypot(dx,dy),k=n>40?40/n:1;moveX=dx*k/40;moveY=dy*k/40;knob.style.transform=`translate(calc(-50% + ${dx*k}px),calc(-50% + ${dy*k}px))`}
// A fixed movement pad and a separate look area. Capture each pointer independently.
const pad=document.querySelector('#pad');
function resetStick(){joyId=null;moveX=moveY=0;knob.style.transform='translate(-50%,-50%)'}
function resetLook(){lookId=null}
function startStick(e){if(joyId!==null)return;e.preventDefault();joyId=e.pointerId;const r=pad.getBoundingClientRect();ox=r.left+r.width/2;oy=r.top+r.height/2;pad.setPointerCapture(e.pointerId);stick(e.clientX,e.clientY)}
pad.addEventListener('pointerdown',startStick);
pad.addEventListener('pointermove',e=>{if(e.pointerId===joyId){e.preventDefault();stick(e.clientX,e.clientY)}});
for(const event of ['pointerup','pointercancel','lostpointercapture'])pad.addEventListener(event,e=>{if(e.pointerId===joyId)resetStick()});
canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'||lookId!==null)return;e.preventDefault();lookId=e.pointerId;lx=e.clientX;ly=e.clientY;canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{if(e.pointerId===lookId){yaw-=(e.clientX-lx)*.004;pitch=Math.max(-1.3,Math.min(1.3,pitch-(e.clientY-ly)*.004));lx=e.clientX;ly=e.clientY}});
for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>{if(e.pointerId===lookId)resetLook()});
addEventListener('blur',()=>{resetStick();resetLook()});
// Desktop testing: WASD and drag right mouse button.
addEventListener('keydown',e=>keys.add(e.code));addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear());canvas.addEventListener('contextmenu',e=>e.preventDefault());let mouse=false;canvas.addEventListener('mousedown',e=>{if(e.button===2)mouse=true});addEventListener('mouseup',()=>mouse=false);addEventListener('mousemove',e=>{if(mouse){yaw-=e.movementX*.004;pitch=Math.max(-1.3,Math.min(1.3,pitch-e.movementY*.004))}});
function blocked(a,b){return solids.some(s=>Math.abs(a-s.x)<s.w/2+.28&&Math.abs(b-s.z)<s.d/2+.28)}
// Never spawn inside a collider; find a nearby clear position if necessary.
if(blocked(x,z)){
  const sx=x,sz=z; let found=false;
  for(let r=1;r<=20&&!found;r++)for(let a=0;a<16;a++){
    const nx=sx+Math.cos(a*Math.PI/8)*r,nz=sz+Math.sin(a*Math.PI/8)*r;
    if(!blocked(nx,nz)){x=nx;z=nz;found=true;break;}
  }
  if(!found)hint.textContent='Ошибка: нет свободной точки появления';
}

// Player state. All durations use monotonic time, in milliseconds.
const $=id=>document.getElementById(id);
let boots=false;
let hp=100,stamina=100,food=0,copper=0,money=0,lastExertion=-Infinity,lastMeal=-Infinity,sprinting=false,current=null,noticeUntil=0,kickUntil=0;
function notify(msg){$('notice').textContent=msg;noticeUntil=performance.now()+2400;}
function updateHUD(now){
 $('hpbar').style.width=hp+'%';$('hptext').textContent=Math.round(hp)+'/100';
 $('stbar').style.width=stamina+'%';$('sttext').textContent=Math.round(stamina)+'/100';
 $('inventory').textContent=`Еда: ${food} · Медь: ${copper} г · ₽${money.toFixed(2)}${boots?' · Берцы':''}`;
 const cd=Math.max(0,Math.ceil((20000-(now-lastMeal))/1000));
 $('food').textContent=cd?`Еда ${cd}с`:'Еда';$('food').disabled=food<1||cd>0||hp>=100;
 $('kick').disabled=stamina<20;$('sprint').disabled=stamina<=0;
 if(now>noticeUntil)$('notice').textContent='';
}
function kick(){const now=performance.now();if(stamina<20||now<kickUntil||hp<=0)return;stamina-=20;lastExertion=now;kickUntil=now+450;
 let victim=null,dist=2.3;for(const n of npcs){if(n.state!=='hostile')continue;const vx=n.x-x,vz=n.z-z,d=Math.hypot(vx,vz);if(d<dist&&(-Math.sin(yaw)*vx-Math.cos(yaw)*vz)/Math.max(d,.01)>.45){victim=n;dist=d;}}
 if(!victim){notify('Пинок');return;}victim.hp=Math.max(0,victim.hp-(boots?24:20));
 if(victim.hp===0){victim.state='dead';victim.mesh.visible=false;let loot=victim.kind==='dog'?'еда':'ничего';if(victim.kind==='dog')food++;else if(Math.random()<.6){const g=300+Math.floor(Math.random()*201);copper+=g;loot=`медь ${g} г`;}notify('Победа! Добыча: '+loot);}else notify(`Попадание: ${victim.hp} HP`);
}
function eat(){const now=performance.now();if(food<1||hp>=100||now-lastMeal<20000)return;food--;hp=Math.min(100,hp+20);lastMeal=now;notify('Еда: +20 здоровья');}
$('testdamage').addEventListener('click',()=>{hp=Math.max(0,hp-20);notify('Тест: −20 HP');});
$('kick').addEventListener('click',kick);$('food').addEventListener('click',eat);
const sprint=$('sprint');sprint.addEventListener('pointerdown',e=>{e.preventDefault();sprinting=true;sprint.setPointerCapture(e.pointerId)});
for(const ev of ['pointerup','pointercancel','lostpointercapture'])sprint.addEventListener(ev,()=>sprinting=false);
addEventListener('blur',()=>sprinting=false);
addEventListener('keydown',e=>{if(e.repeat)return;if(e.code==='KeyF')kick();if(e.code==='KeyH')eat();if(e.code==='KeyE'&&!action.hidden)action.click()});
action.addEventListener('click',()=>{
 if(!current)return;
 if(current.type==='buyer'){
  if(!copper){notify('Нет меди для продажи');return;}
  const earned=copper*0.5;money+=earned;copper=0;notify(`Медь продана: +${earned.toFixed(2)} ₽`);return;
 }
 if(current.type==='store'){
  if(boots){notify('Берцы уже надеты');return;}
  if(money<2000){notify('Нужно 2000 ₽');return;}
  money-=2000;boots=true;notify('Берцы куплены: скорость и урон +20%');return;
 }
 const now=performance.now();if(current.nextSearch>now){notify('Подожди до повторного обыска');return;}
 current.nextSearch=now+60000;let found=[];
 if(Math.random()<.30){food++;found.push('еда');}
 if(Math.random()<.20){const grams=100+Math.floor(Math.random()*301);copper+=grams;found.push(`медь ${grams} г`);}
 notify(found.length?'Найдено: '+found.join(', '):'Пусто');
});
// NPCs are placed beside each bin. Aggression is rolled once per approach.
const npcs=[];
function makeNPC(t,i){
 const kind=i%2===0?'dog':'person', mesh=new T.Group();
 const mat=new T.MeshLambertMaterial({color:kind==='dog'?0x795335:0x555a4c});
 const part=(w,h,d,px,py,pz)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat);m.position.set(px,py,pz);mesh.add(m);};
 if(kind==='dog'){part(.45,.4,.85,0,.52,0);part(.4,.4,.4,0,.75,-.43);for(const a of [-.15,.15])for(const b of [-.28,.28])part(.12,.35,.12,a,.2,b);}
 else {part(.52,.75,.32,0,1.05,0);part(.32,.32,.32,0,1.59,0);for(const a of [-.15,.15])part(.19,.7,.25,a,.35,0);for(const a of [-.34,.34])part(.16,.65,.23,a,1.03,0);}
 const n={kind,mesh,x:t.x+1.7,z:t.z+1.2,hp:kind==='dog'?40:80,state:'idle',inside:false,attackAt:0};mesh.position.set(n.x,0,n.z);scene.add(mesh);npcs.push(n);
}
targets.filter(t=>t.type==='bin').forEach(makeNPC);
function updateNPC(now,dt){
 for(const n of npcs){if(n.state==='dead')continue;let d=Math.hypot(x-n.x,z-n.z);
 if(n.state==='idle'&&d<5&&!n.inside){n.inside=true;if(Math.random()<.5){n.state='hostile';notify(n.kind==='dog'?'Собака нападает!':'Бомж нападает!');}}
 if(d>6)n.inside=false;
 if(n.state==='hostile'&&hp>0){if(d>1.15){let step=Math.min(d-1.15,dt*1.6);let nx=n.x+(x-n.x)/d*step,nz=n.z+(z-n.z)/d*step;if(!blocked(nx,n.z))n.x=nx;if(!blocked(n.x,nz))n.z=nz;}
 else if(now>=n.attackAt){hp=Math.max(0,hp-(n.kind==='dog'?20:10));n.attackAt=now+1500;notify(hp?'Получен урон':'Персонаж повержен. Обнови страницу для перезапуска.');}
 n.mesh.position.set(n.x,0,n.z);n.mesh.rotation.y=Math.atan2(n.x-x,n.z-z);
 }
 }
}
let last=performance.now(),diag=0;function frame(now){let dt=Math.min((now-last)/1000,.1);last=now;let a=moveX+(keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0),b=moveY+(keys.has('KeyS')?1:0)-(keys.has('KeyW')?1:0);let n=Math.max(1,Math.hypot(a,b));a/=n;b/=n;let moving=Math.hypot(a,b)>.05,run=moving&&(sprinting||keys.has('ShiftLeft')||keys.has('ShiftRight'))&&stamina>0;
if(run){stamina=Math.max(0,stamina-18*dt);lastExertion=now;}else if(now-lastExertion>=3000){stamina=Math.min(100,stamina+15*dt);}
let speed=(run?5.8:3.5)*(boots?1.2:1);let dx=(Math.cos(yaw)*a+Math.sin(yaw)*b)*speed*dt,dz=(-Math.sin(yaw)*a+Math.cos(yaw)*b)*speed*dt;if(hp>0){if(!blocked(x+dx,z))x+=dx;if(!blocked(x,z+dz))z+=dz;}updateNPC(now,dt);camera.position.set(x,1.65,z);camera.rotation.set(pitch,yaw,0,'YXZ');current=null;let best=2.7;for(const t of targets){let vx=t.x-x,vz=t.z-z,d=Math.hypot(vx,vz);if(d<best&&(-Math.sin(yaw)*vx-Math.cos(yaw)*vz)/Math.max(d,.01)>.75){current=t;best=d}}action.hidden=!current;action.textContent=current?.type==='buyer'?'Продать медь':current?.type==='store'?(boots?'Берцы куплены':'Купить берцы · 2000 ₽'):current?.nextSearch>now?`Бак: ${Math.ceil((current.nextSearch-now)/1000)} с`:'Обыскать';updateHUD(now);if(now-diag>300){diag=now;hint.textContent=`v0.5.4 · X ${x.toFixed(1)} Z ${z.toFixed(1)} · джойстик ${Math.hypot(moveX,moveY).toFixed(1)} · ${blocked(x,z)?'внутри объекта':'свободно'}`;}renderer.render(scene,camera);requestAnimationFrame(frame)}requestAnimationFrame(frame);
