import * as T from 'https://unpkg.com/three@0.160.1/build/three.module.js';
import {buildWorld} from './world.js?v=0621';
const canvas=document.querySelector('#scene'), joy=document.querySelector('#joy'), knob=joy.querySelector('i'), action=document.querySelector('#action'), hint=document.querySelector('#hint'), attackButton=document.querySelector('#attack');
const scene=new T.Scene();scene.background=new T.Color(0xa5b6c0);scene.fog=new T.Fog(0xa5b6c0,55,125);
const camera=new T.PerspectiveCamera(72,innerWidth/innerHeight,.08,220);camera.rotation.order='YXZ';
const renderer=new T.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=false;renderer.shadowMap.type=T.PCFSoftShadowMap;
scene.add(new T.HemisphereLight(0xd3dfeb,0x746e5b,1.1));const sun=new T.DirectionalLight(0xffe4bc,1.65);sun.position.set(-25,45,20);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-48,right:48,top:48,bottom:-48,near:1,far:120});sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.0005;scene.add(sun);
const {solids,targets,footpaths,parkingSpots,fuelSpots}=buildWorld(scene);let x=35,z=78,yaw=0,pitch=0,moveX=0,moveY=0,joyId=null,lookId=null,ox=0,oy=0,lx=0,ly=0;const keys=new Set();
function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)}addEventListener('resize',resize);
function stick(cx,cy){let dx=cx-ox,dy=cy-oy,n=Math.hypot(dx,dy),k=n>40?40/n:1;moveX=dx*k/40;moveY=dy*k/40;knob.style.transform=`translate(calc(-50% + ${dx*k}px),calc(-50% + ${dy*k}px))`}
// A fixed movement pad and a separate look area. Capture each pointer independently.
const pad=document.querySelector('#pad');
function resetStick(){joyId=null;moveX=moveY=0;knob.style.transform='translate(-50%,-50%)'}
function resetLook(){lookId=null}
function releaseStick(e){if(joyId!==null&&(!e||e.pointerId===joyId))resetStick()}
function startStick(e){if(joyId!==null)return;e.preventDefault();joyId=e.pointerId;const r=pad.getBoundingClientRect();ox=r.left+r.width/2;oy=r.top+r.height/2;try{pad.setPointerCapture(e.pointerId)}catch(_){}stick(e.clientX,e.clientY)}
pad.addEventListener('pointerdown',startStick);
pad.addEventListener('pointermove',e=>{if(e.pointerId===joyId){e.preventDefault();stick(e.clientX,e.clientY)}});
// Release globally as well as on the pad: mobile browsers can deliver the final
// pointer event outside the original control or cancel it during an app gesture.
for(const event of ['pointerup','pointercancel'])window.addEventListener(event,releaseStick,{passive:true});
pad.addEventListener('lostpointercapture',releaseStick);
canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'||lookId!==null)return;e.preventDefault();lookId=e.pointerId;lx=e.clientX;ly=e.clientY;canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{if(e.pointerId===lookId){yaw-=(e.clientX-lx)*.004;pitch=Math.max(-1.3,Math.min(1.3,pitch-(e.clientY-ly)*.004));lx=e.clientX;ly=e.clientY}});
for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>{if(e.pointerId===lookId)resetLook()});
addEventListener('blur',()=>{resetStick();resetLook();sprinting=false;keys.clear();mouse=false});document.addEventListener('visibilitychange',()=>{if(document.hidden){resetStick();resetLook();sprinting=false;keys.clear();mouse=false}});addEventListener('pagehide',()=>{resetStick();resetLook();sprinting=false;keys.clear();mouse=false});
// Desktop testing: WASD and drag right mouse button.
addEventListener('keydown',e=>keys.add(e.code));addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear());canvas.addEventListener('contextmenu',e=>e.preventDefault());let mouse=false;canvas.addEventListener('mousedown',e=>{if(e.button===2)mouse=true});addEventListener('mouseup',()=>mouse=false);addEventListener('mousemove',e=>{if(mouse){yaw-=e.movementX*.004;pitch=Math.max(-1.3,Math.min(1.3,pitch-e.movementY*.004))}});
function npcBlocked(a,b){return npcs.some(n=>n.state!=='dead'&&!n.seated&&Math.hypot(n.x-a,n.z-b)<(n.kind==='micro'?.43:.62));}
function blocked(a,b){return solids.some(s=>Math.abs(a-s.x)<s.w/2+.28&&Math.abs(b-s.z)<s.d/2+.28)}
function blockedNPC(a,b){return solids.some(s=>!s.npcPass&&Math.abs(a-s.x)<s.w/2+.22&&Math.abs(b-s.z)<s.d/2+.22)}
function safeRoadCross(n,nx,nz){
 const oldSide=n.z < -15.5, newSide=nz < -15.5;
 const oldNorth=n.z > -8.5, newNorth=nz > -8.5;
 if(!(oldSide!==newSide || oldNorth!==newNorth))return true;
 const crossX=nx;
 return !traffic.some(t=>Math.abs(t.x-crossX)<13&&Math.abs(t.z+12)<4.5);
}
// Never spawn inside a collider; find a nearby clear position if necessary.
if(blocked(x,z)){
  const sx=x,sz=z; let found=false;
  for(let r=1;r<=20&&!found;r++)for(let a=0;a<16;a++){
    const nx=sx+Math.cos(a*Math.PI/8)*r,nz=sz+Math.sin(a*Math.PI/8)*r;
    if(!blocked(nx,nz)){x=nx;z=nz;found=true;break;}
  }
  if(!found)hint.textContent='Ошибка: нет свободной точки появления';
}

const $=id=>document.getElementById(id);
let tripUntil=0, outfit=false;
let level=1,xp=0,points=0,upHP=0,upSt=0,upPower=0,ascension=0;
const maxHP=()=>100+20*upHP, maxSt=()=>100+10*upSt, need=()=>100+50*(level-1);
function gainXP(v){xp+=v;while(xp>=need()){xp-=need();level++;points++;notify('Новый уровень! Очко улучшения');}renderStats();}
function gainAscension(v){const before=ascension;ascension=Math.min(100,ascension+v);if(ascension>=100&&before<100)notify('Цель достигнута: Восхождение!');renderStats();saveGame();}
function renderStats(){const el=$('levelinfo');if(el)el.textContent=`Уровень ${level} · опыт ${xp}/${need()} XP · очки прокачки: ${points} · Восхождение: ${ascension}/100`;}
let poisonUntil=0,boots=false,hp=100,stamina=100,copper=0,money=0,lastExertion=-Infinity,lastMeal=-Infinity,sprinting=false,current=null,noticeUntil=0,kickUntil=0,energyUntil=0,beerUntil=0;
const items={expired:{name:'Просрочка',icon:'🥫'},energy:{name:'Энергетик',icon:'⚡'},beer:{name:'Пиво',icon:'🍺'},shawarma:{name:'Шаурма',icon:'🌯'},lyrica:{name:'Лирика',icon:'💊'},medkit:{name:'Аптечка',icon:'🩹'},charcoal:{name:'Активированный уголь',icon:'⚫'},cigarette:{name:'Сигарета',icon:'🚬'}};
const bag={expired:0,energy:0,beer:0,shawarma:0,lyrica:0,medkit:0,charcoal:0,cigarette:0},slots=[null,null,null];let selected=null,shopOpen=false,shopKind="store";
const itemCooldowns={food:0,drink:0,medicine:0,cigarette:0};let luckUntil=0;const luckActive=now=>now<luckUntil;const luckScale=now=>luckActive(now)?1.3:1;
function notify(msg){$('notice').textContent=msg;noticeUntil=performance.now()+2400;}
function addItem(k){bag[k]++;renderBag();}
function renderBag(){
 $('quick').replaceChildren();slots.forEach((k,i)=>{const b=document.createElement('button');b.textContent=k?`${items[k].icon} ${bag[k]}`:'＋';b.title=k?items[k].name:'Пустая ячейка';b.onclick=()=>k?useItem(k):openBag(false);$('quick').append(b);});
 $('bagitems').replaceChildren();for(const [k,v] of Object.entries(items)){const b=document.createElement('button');b.disabled=!bag[k];b.textContent=bag[k]?`${v.icon} ${bag[k]}`:'·';b.title=v.name;b.className=selected===k?'selected':'';b.onclick=()=>{selected=k;renderBag()};$('bagitems').append(b);}
 $('bagslots').replaceChildren();slots.forEach((k,i)=>{const b=document.createElement('button');b.textContent=`${i+1}: ${k?items[k].icon:'пусто'}`;b.onclick=()=>{if(!selected)return;const old=slots.indexOf(selected);if(old>=0&&old!==i)slots[old]=slots[i];slots[i]=selected;selected=null;renderBag()};$('bagslots').append(b);});
 if(!Object.values(bag).some(Boolean))$('bagitems').textContent='Пусто';
 $('shopitems').replaceChildren();if(shopOpen){for(const [k,price] of (shopKind==='pharmacy'?[['medkit',500],['lyrica',1000],['charcoal',200]]:shopKind==='clothes'?[]:[['energy',120],['beer',200]])){const b=document.createElement('button');b.textContent=`${items[k].icon} ${items[k].name} · ${price} ₽`;b.onclick=()=>{if(money<price){notify('Недостаточно денег');return;}money-=price;addItem(k);notify('Куплено: '+items[k].name)};$('shopitems').append(b);}if(shopKind==='pharmacy'||shopKind==='store')return;const boot=document.createElement('button');boot.textContent=boots?'Берцы куплены':'Берцы · 2000 ₽';boot.disabled=boots;boot.onclick=()=>{if(money<2000){notify('Недостаточно денег');return;}money-=2000;boots=true;notify('Берцы куплены');renderBag();};$('shopitems').append(boot);const coat=document.createElement('button');coat.textContent=outfit?'Одежда куплена':'Одежда · 5000 ₽';coat.disabled=outfit;coat.onclick=()=>{if(money<5000){notify('Недостаточно денег');return;}money-=5000;outfit=true;notify('Одежда надета: защита +10%');renderBag();saveGame();};$('shopitems').append(coat);}
}
function openBag(shop){shopKind=shop==='pharmacy'?'pharmacy':shop==='clothes'?'clothes':'store';shopOpen=!!shop;$('bagpanel').hidden=false;$('shopitems').hidden=!shop; $('tradepanel').hidden=true;selected=null;renderBag();}
$('hud').addEventListener('click',()=>openBag(false));$('hud').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openBag(false);}});$('closebag').onclick=()=>$('bagpanel').hidden=true;
$('bagup').onclick=()=> $('bagpanel').scrollBy({top:-260,behavior:'smooth'});
$('bagdown').onclick=()=> $('bagpanel').scrollBy({top:260,behavior:'smooth'});
function useItem(k){
 const now=performance.now();if(!bag[k]||hp<=0)return;
 const group=['expired','shawarma'].includes(k)?'food':['energy','beer'].includes(k)?'drink':['lyrica','medkit','charcoal'].includes(k)?'medicine':k==='cigarette'?'cigarette':null;
 const delay={food:30000,drink:40000,medicine:60000,cigarette:60000};
 if(group&&now<itemCooldowns[group]){notify(`Подожди ${Math.ceil((itemCooldowns[group]-now)/1000)} с`);return;}
 if((k==='expired'||k==='shawarma')&&hp>=maxHP()){notify('Здоровье полное');return;}
 bag[k]--;if(!bag[k])for(let i=0;i<3;i++)if(slots[i]===k)slots[i]=null;
 if(group)itemCooldowns[group]=now+delay[group];
 if(k==='medkit'){hp=Math.min(maxHP(),hp+80);poisonUntil=tripUntil=0;notify('Аптечка: +80 HP, негативные эффекты сняты');}
 if(k==='charcoal'){poisonUntil=0;notify('Уголь: отравление снято');}
 if(k==='lyrica'){tripUntil=now+30000;stamina=maxSt();gainAscension(15);notify('Лирика: +15 восхождения');}
 if(k==='energy'){energyUntil=now+120000;notify('Энергетик: выносливость не расходуется 2 минуты');}
 if(k==='beer'){beerUntil=now+60000;gainAscension(5);notify('Пиво: +5 восхождения');}
 if(k==='cigarette'){luckUntil=now+60000;gainAscension(5);notify('Сигарета: +5 восхождения и удача +30%');}
 if(k==='expired'||k==='shawarma'){hp=Math.min(maxHP(),hp+(k==='expired'?20:40));const poison=Math.random()<(k==='expired'?.4:.2);if(poison){poisonUntil=now+30000;stamina=Math.min(stamina,40);}notify(poison?'Отравление: максимум выносливости 40 на 30 секунд':'Здоровье восстановлено');}
 renderBag();saveGame();
}
function updateHUD(now){
 $('hpbar').style.width=(hp/maxHP()*100)+'%';$('hptext').textContent=Math.round(hp)+'/'+maxHP();
 $('stbar').style.width=(stamina/(now<poisonUntil?40:maxSt())*100)+'%';$('sttext').textContent=Math.round(stamina)+'/'+(now<poisonUntil?40:maxSt());
 const effects=[];if(boots)effects.push('Берцы');if(outfit)effects.push('Защитная одежда');if(poisonUntil>now)effects.push('Отравление '+Math.ceil((poisonUntil-now)/1000)+'с');if(energyUntil>now)effects.push('Энергетик '+Math.ceil((energyUntil-now)/1000)+'с');if(beerUntil>now)effects.push('Пиво '+Math.ceil((beerUntil-now)/1000)+'с');if(tripUntil>now)effects.push('Лирика '+Math.ceil((tripUntil-now)/1000)+'с');if(luckUntil>now)effects.push('Удача +30% '+Math.ceil((luckUntil-now)/1000)+'с');
 $('characterinfo').innerHTML=`<span>Здоровье</span><strong>${Math.round(hp)} / ${maxHP()} HP</strong><span>Выносливость</span><strong>${Math.round(stamina)} / ${now<poisonUntil?40:maxSt()}</strong>`;
 $('inventorystats').textContent=`Деньги: ${money.toFixed(2)} ₽\nМедь: ${copper} г\nЭффекты: ${effects.join(', ')||'нет'}\nВосхождение: ${ascension}/100`;
 if(now>noticeUntil)$('notice').textContent='';
}
// First-person boot briefly enters the bottom of the view during a kick.
const kickView=new T.Group();camera.add(kickView);scene.add(camera);
const bootView=new T.Mesh(new T.BoxGeometry(.23,.18,.48),new T.MeshLambertMaterial({color:0x30332d}));
bootView.position.set(.22,-.27,-.55);kickView.add(bootView);kickView.visible=false;
function scatterMicroGroup(n,now){
 const g=n?.microGroup;if(!g)return;g.scattered=true;
 for(const m of g.members){if(m!==n&&m.state!=='dead'){m.fightTarget=null;m.state='flee';m.fleeUntil=now+10000+Math.random()*5000;m.wanderGoal=null;}}
}
function defeatNPC(n,now,source){
 if(!n||n.state==='dead')return;
 n.state='dead';n.deathAt=now;n.respawnAt=now+60000;n.fightTarget=null;n.destination=null;n.wanderGoal=null;n.deathVx=(Math.random()-.5)*5+(source?.kind==='police'?0:0);n.deathVz=(Math.random()-.5)*5-2;n.deathVy=4.5+Math.random()*2;n.deathSpin=(Math.random()-.5)*9;n.deathHidden=false;
 if(n.kind==='addict'&&!n.lootDropped){n.lootDropped=true;if(Math.random()<.30)dropAt(n.x,n.z,'cigarette');if(Math.random()<.30)dropAt(n.x+.35,n.z+.25,'lyrica');}
 if(n.kind==='micro')scatterMicroGroup(n,now);
}
function reviveNPC(n,now){
 let rx=n.homeX,rz=n.homeZ;
 const occupied=(a,b)=>!spawnSafe(a,b)||blocked(a,b)||blockedNPC(a,b)||npcBlocked(a,b)||(typeof carBlocked==='function'&&carBlocked(a,b));
 if(occupied(rx,rz)){
  let found=false;
  for(let r=1;r<16&&!found;r+=.5)for(let a=0;a<32;a++){
   const ang=a*Math.PI/16,xx=rx+Math.cos(ang)*r,zz=rz+Math.sin(ang)*r;
   if(!occupied(xx,zz)){rx=xx;rz=zz;found=true;break;}
  }
  if(!found){n.respawnAt=now+2500;n.mesh.visible=false;return;}
 }
 n.x=rx;n.z=rz;n.homeX=rx;n.homeZ=rz;n.lootDropped=false;n.hp=n.maxHp;n.state=['street','bench','micro'].includes(n.kind)?'civilian':'idle';n.fightTarget=null;n.lastHit=now;n.inside=false;n.alerted=false;n.mesh.visible=true;n.mesh.rotation.set(0,0,0);n.mesh.position.set(n.x,0,n.z);n.deathAt=null;n.respawnAt=null;n.deathHidden=false;n.walkPhase=Math.random()*6.28;
}
function kick(){const now=performance.now();if(hp<=0||now<kickUntil)return;if(stamina<20&&now>=energyUntil&&now>=tripUntil){notify('Не хватает выносливости');return;}if(now>=energyUntil&&now>=tripUntil)stamina-=20;lastExertion=now;kickUntil=now+450;
 let victim=null,dist=2.3;for(const n of npcs){if(n.state==='dead')continue;const vx=n.x-x,vz=n.z-z,d=Math.hypot(vx,vz);if(d<dist&&(-Math.sin(yaw)*vx-Math.cos(yaw)*vz)/Math.max(d,.01)>.45){victim=n;dist=d;}}
 if(!victim){notify('Перед тобой никого нет');return;}
 victim.lastHit=now;if(victim.state!=='hostile'){victim.state='hostile';victim.attackAt=now+800;victim.lastSeen=now;}
 victim.hp=Math.max(0,victim.hp-((boots?30:20)+5*upPower));
 if(victim.hp===0){defeatNPC(victim,now,null);gainXP(25);let loot=[];
 if(victim.kind==='dog'){let k=Math.random()<.5?'shawarma':'expired';pickup(victim.x,victim.z,k);loot.push(items[k].name);}
 else if(victim.kind==='street'||victim.kind==='bench'){let amount=100+Math.floor(Math.random()*401);dropAt(victim.x,victim.z,'cash',amount);loot.push(`${amount} ₽`);for(const [k,prob] of [['energy',.1],['beer',victim.kind==='bench'?.15:0]])if(Math.random()<prob){pickup(victim.x,victim.z,k);loot.push(items[k].name);}}
 else if(victim.kind==='addict'){loot.push('возможная добыча выпала');}
 else {if(Math.random()<.6){const grams=300+Math.floor(Math.random()*201);dropAt(victim.x,victim.z,'copper',grams);loot.push(`медь ${grams} г`);}if(Math.random()<.15){pickup(victim.x,victim.z,'beer');loot.push('пиво');}}
 notify('Победа! '+(loot.join(', ')||'пусто'));}else notify(`Попадание: ${victim.hp} HP`);
}
attackButton.addEventListener('click',e=>{e.preventDefault();kick();});
const sprint=$('sprint');sprint.addEventListener('pointerdown',e=>{e.preventDefault();sprinting=true;sprint.setPointerCapture(e.pointerId)});for(const ev of ['pointerup','pointercancel','lostpointercapture'])sprint.addEventListener(ev,()=>sprinting=false);addEventListener('blur',()=>sprinting=false);
function interact(){if(hp<=0)return;if(!current){notify('Рядом нет объекта для взаимодействия');return;}const now=performance.now();
 if(current.type==='pickup'){const p=current;if(p.taken)return;p.taken=true;scene.remove(p.sprite);if(p.item==='cash'){const v=p.amount??(100+Math.floor(Math.random()*401));money+=v;notify('Подобрано: '+v+' ₽');}else{bag[p.item]=(bag[p.item]||0)+(p.amount||1);renderBag();notify('Подобрано: '+items[p.item].name+(p.amount>1?' ×'+p.amount:''));}return;}
 if(current.type==='askcig'){const n=current.npc;if(!n||n.state==='dead')return;if(Math.random()<.7){notify('Прохожий отказался дать сигарету');}else{bag.cigarette=(bag.cigarette||0)+1;renderBag();notify('Прохожий дал сигарету');}return;}
 if(current.type==='micro'){const n=current.npc;if(n){n.playerInteraction=true;}if(n.robbed){notify('Уже обобран');return;}n.robbed=true;if(Math.random()<.5){const v=100+Math.floor(Math.random()*101);money+=v;notify('Получено '+v+' ₽');}else notify('Денег нет');return;}
 if(current.type==='poor'){openPoorTrade(current.npc);return;}
 if(current.type==='bum'){openTrade(current.npc);return;}
 if(['bin','smallbin','dumpbin','shed','garage'].includes(current.type)){searchContainer(current);return;}
 if(current.type==='buyer'){if(!copper){notify('Нет меди для продажи');return;}const earned=copper*.5;money+=earned;gainXP(Math.max(1,Math.floor(copper/10)));copper=0;notify(`Медь продана: +${earned.toFixed(2)} ₽`);return;}
 if(current.type==='store'||current.type==='beerstore'){openBag(true);return;}
 if(current.type==='clothesstore'){openBag('clothes');return;}
 if(current.type==='pharmacy'){openBag('pharmacy');return;}
 if(current.type==='trader'){openTrade(current.npc);return;}
 if(current.type==='bench'){notify('Здесь больше нечего искать');return;}
}
function searchContainer(site){
 const now=performance.now();if(site.searched){notify('Здесь уже обыскали');return;}site.searched=true;
 const tables={
  bin:[['expired',.40],['shawarma',.20],['beer',.05],['copper',.30,200,500],['cigarette',.10]],
  dumpbin:[['expired',.50],['shawarma',.20],['beer',.10],['energy',.10],['cigarette',.10],['cigarette',.05,20,20]],
  smallbin:[['shawarma',.40],['energy',.05],['beer',.05],['cigarette',.20]],
  shed:[['copper',.40,200,500],['lyrica',.10],['cigarette',.05,20,20]],
  garage:[['copper',.40,300,700],['lyrica',.10],['beer',.10],['cigarette',.20]]
 };
 const table=tables[site.type]||[];let drops=[];for(const row of table){const [item,chance,min,max]=row;if(Math.random()<chance*luckScale(now)){const amount=min===undefined?1:min+Math.floor(Math.random()*(max-min+1));drops.push({item,amount});}}
 if(!drops.length){notify('Ничего не найдено');return;}
 let made=0;for(let i=0;i<drops.length;i++){const d=drops[i];if(d.item==='copper'){dropAt(site.x,site.z,'copper',d.amount);made++;}else{dropAt(site.x,site.z,d.item,d.amount);made+=d.amount;}}
 notify(`Обыск завершён. На земле: ${drops.map(d=>d.item==='copper'?`медь ${d.amount} г`:d.amount>1?`${items[d.item].name} ×${d.amount}`:items[d.item].name).join(', ')}`);
}
// Each peaceful NPC has an independent refusal chance, increased after a sale.
let activeTrader=null;
function openTrade(n){
 if(!n||!['person','bum'].includes(n.kind)||n.state==='dead'||n.tradeClosed)return;
 
 activeTrader=n;$('bagpanel').hidden=true;$('tradepanel').hidden=false;
 const list=$('tradeitems');list.replaceChildren();
 $('tradeinfo').textContent=`Медь: ${copper} г. Цены в граммах меди.`;
 const sell=document.createElement('button');sell.textContent='Продать лирику · 500 ₽';sell.disabled=!bag.lyrica;sell.onclick=()=>{if(!bag.lyrica||n.state==='dead'||n.tradeClosed)return;if(Math.random()<n.refusal){n.tradeClosed=true;$('tradepanel').hidden=true;notify('Торговец отказался');return;}bag.lyrica--;if(!bag.lyrica)for(let i=0;i<3;i++)if(slots[i]==='lyrica')slots[i]=null;money+=500;n.refusal=Math.min(1,n.refusal+.2);renderBag();$('tradepanel').hidden=true;notify('Продано за 500 ₽');};list.append(sell);
 for(const k of ['shawarma','beer','expired']){
  const b=document.createElement('button');const price=n.prices[k];
  b.textContent=`${items[k].icon} ${items[k].name} · ${price} г`;b.disabled=!bag[k];
  b.onclick=()=>{if(!['person','bum'].includes(n.kind)||n.state==='dead'||n.tradeClosed||!bag[k])return;
   if(Math.random()<n.refusal){n.tradeClosed=true;$('tradepanel').hidden=true;notify('Торговец отказался. Торг закрыт.');return;}
   bag[k]--;if(!bag[k])for(let i=0;i<3;i++)if(slots[i]===k)slots[i]=null;
   copper+=price;n.refusal=Math.min(1,n.refusal+.2);notify('Сделка совершена');renderBag();$('tradepanel').hidden=true;
  };list.append(b);
 }
}
$('closetrade').onclick=()=>{$('tradepanel').hidden=true;activeTrader=null;};
function openPoorTrade(n){
 if(!n||n.kind!=='poor'||n.state==='dead'||n.tradeClosed)return;
 activeTrader=n;$('bagpanel').hidden=true;$('tradepanel').hidden=false;
 const list=$('tradeitems');list.replaceChildren();
 $('tradeinfo').textContent=`Нищий · Деньги: ${money.toFixed(2)} ₽ · Отказ: ${Math.round(n.refusal*100)}%`;
 for(const [k,price] of [['cigarette',100],['beer',150]]){
  const b=document.createElement('button');b.textContent=`${items[k].icon} Продать ${items[k].name} · ${price} ₽`;b.disabled=!bag[k];
  b.onclick=()=>{
   if(!bag[k]||n.state==='dead'||n.tradeClosed)return;
   if(Math.random()<n.refusal){n.tradeClosed=true;$('tradepanel').hidden=true;notify('Нищий отказался от сделки');return;}
   bag[k]--;if(!bag[k])for(let i=0;i<3;i++)if(slots[i]===k)slots[i]=null;
   money+=price;n.poorDeals=(n.poorDeals||0)+1;n.refusal=Math.min(1,.35+.20*n.poorDeals);
   $('tradeinfo').textContent=`Нищий · Деньги: ${money.toFixed(2)} ₽ · Отказ: ${Math.round(n.refusal*100)}%`;
   renderBag();$('tradepanel').hidden=true;notify(`Продано: +${price} ₽`);
  };list.append(b);
 }
}

// The shop also sells the permanent boots upgrade.
$('interact').onclick=interact;$('action').hidden=true;
addEventListener('keydown',e=>{if(e.repeat)return;if(e.code==='KeyF')kick();if(e.code==='KeyE')interact();if(e.code==='KeyI')openBag(false);if(['Digit1','Digit2','Digit3'].includes(e.code)){const k=slots[Number(e.code.slice(-1))-1];if(k)useItem(k);}});
function spawnSafe(a,b){return Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a)<89&&Math.abs(b)<89&&!solids.some(s=>Math.abs(a-s.x)<s.w/2+.5&&Math.abs(b-s.z)<s.d/2+.5);}
// NPCs are placed beside each bin. Aggression is rolled once per approach.
const npcs=[];
function makeNPC(t,kind){
 if(npcs.length>=80)return null;
 const mesh=new T.Group();
 const limbs=[];
 const mat=new T.MeshLambertMaterial({color:kind==='dog'?0x795335:0x555a4c});
 const part=(w,h,d,px,py,pz,parent=mesh,material=mat)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),material);m.position.set(px,py,pz);parent.add(m);return m;};
 const limb=(px,py,pz,w,h,d,material,phase)=>{const joint=new T.Group();joint.position.set(px,py,pz);mesh.add(joint);part(w,h,d,0,-h/2,0,joint,material);limbs.push({joint,phase});};
 let clothColor=0x69735d;
 if(kind==='person')clothColor=0x302e29;
 else if(kind==='street')clothColor=0x63849b;
 else if(kind==='bench')clothColor=0x947653;
 else if(kind==='bum')clothColor=0x3b241b;
 else if(kind==='beggar'||kind==='poor')clothColor=0x68734a;
 else if(kind==='police')clothColor=0x203b63;
 else if(kind==='addict')clothColor=0x4b5148;
 const cloth=new T.MeshLambertMaterial({color:clothColor});
 const skin=new T.MeshLambertMaterial({color:(kind==='beggar'||kind==='poor'||kind==='bum')?0x7d8060:0xb78c70});
 const pants=new T.MeshLambertMaterial({color:kind==='person'?0x25231f:kind==='bum'?0x302018:(kind==='beggar'||kind==='poor')?0x4a5038:0x343b42});
 const shoe=new T.MeshLambertMaterial({color:0x282925});
 if(kind==='dog'){part(.45,.4,.85,0,.52,0);part(.4,.4,.4,0,.75,-.43);for(const a of [-.15,.15])for(const b of [-.28,.28])limb(a,.39,b,.12,.35,.12,mat,a*b>0?0:Math.PI);}
 else {part(.52,.75,.32,0,1.05,0,mesh,cloth);part(.32,.32,.32,0,1.59,0,mesh,skin);part(.34,.1,.34,0,1.76,0,mesh,pants);
  // Simple readable face: eyes, nose and mouth on the front of the head.
  const eyeMat=new T.MeshLambertMaterial({color:0x171513}),whiteMat=new T.MeshLambertMaterial({color:0xe8dfce});
  for(const ex of [-.085,.085]){const eye=new T.Mesh(new T.SphereGeometry(.027,8,6),whiteMat);eye.position.set(ex,1.62,-.166);mesh.add(eye);const pupil=new T.Mesh(new T.SphereGeometry(.014,6,5),eyeMat);pupil.position.set(ex,1.62,-.19);mesh.add(pupil);}
  const nose=new T.Mesh(new T.SphereGeometry(.035,7,6),skin);nose.position.set(0,1.56,-.19);mesh.add(nose);const mouth=part(.09,.018,.018,0,1.49,-.184,mesh,eyeMat);
  if(kind==='police'){const cap=new T.Mesh(new T.BoxGeometry(.38,.09,.38),new T.MeshLambertMaterial({color:0x172b49}));cap.position.set(0,1.79,0);mesh.add(cap);const badge=new T.Mesh(new T.BoxGeometry(.11,.14,.025),new T.MeshLambertMaterial({color:0xd9bd58}));badge.position.set(.13,1.17,-.17);mesh.add(badge);}
  for(const a of [-.15,.15]){limb(a,.72,0,.19,.34,.25,pants,a<0?0:Math.PI);const foot=part(.2,.12,.32,0,-.66,-.035,limbs[limbs.length-1].joint,shoe);limbs[limbs.length-1].foot=foot;const leg=limbs[limbs.length-1].joint;const knee=new T.Group();knee.position.y=-.34;leg.add(knee);part(.18,.34,.23,0,-.17,0,knee,pants);knee.add(foot);foot.position.set(0,-.32,-.035);limbs[limbs.length-1].knee=knee;}for(const a of [-.34,.34]){limb(a,1.35,0,.16,.65,.23,cloth,a<0?Math.PI:0);part(.13,.16,.16,a,.66,0,mesh,skin);}part(.3,.08,.08,0,1.43,-.19,mesh,pants);part(.48,.08,.33,0,.73,0,mesh,shoe);}
 const n={kind,mesh,limbs,walkPhase:Math.random()*6.28,prevX:0,prevZ:0,x:t.x+(t.exact?0:1.7),z:t.z+(t.exact?0:1.2),hp:kind==='police'?100:kind==='addict'?120:kind==='dog'?40:(kind==='micro'?50:(kind==='street'||kind==='bench'?100:80)),maxHp:kind==='police'?100:kind==='addict'?120:kind==='dog'?40:(kind==='micro'?50:(kind==='street'||kind==='bench'?100:80)),homeX:t.x+(t.exact?0:1.7),homeZ:t.z+(t.exact?0:1.2),state:(kind==='street'||kind==='bench'||kind==='micro')?'civilian':'idle',inside:false,attackAt:0,refusal:kind==='poor'?.35:.2,poorDeals:0,prices:{shawarma:600+Math.floor(Math.random()*201)-100,beer:400+Math.floor(Math.random()*201)-100,expired:200+Math.floor(Math.random()*201)-100}};if(blocked(n.x,n.z)||blockedNPC(n.x,n.z)||!spawnSafe(n.x,n.z)||npcBlocked(n.x,n.z)){
  const sx=n.x,sz=n.z;let found=false;
  // Search a broad ring, checking static geometry and existing NPC bodies.
  for(let r=.75;r<=14&&!found;r+=.35)for(let a=0;a<32;a++){
   const ang=a*Math.PI/16,xx=sx+Math.cos(ang)*r,zz=sz+Math.sin(ang)*r;
   if(spawnSafe(xx,zz)&&!blocked(xx,zz)&&!blockedNPC(xx,zz)&&!npcBlocked(xx,zz)&&Math.abs(zz+12)>5.5){n.x=xx;n.z=zz;found=true;break;}
  }
  if(!found)return null;
 }
 n.homeX=n.x;n.homeZ=n.z;if(kind==='bench'){n.x=t.x;n.z=t.z;}if(kind==='micro')mesh.scale.setScalar(.68);mesh.position.set(n.x,0,n.z);scene.add(mesh);npcs.push(n);return n;
}
targets.filter(t=>t.type==='bin').forEach(t=>{
 if(Math.random()>=(t.spawnChance??.16))return;
 if(Math.random()<.3){makeNPC(t,'dog');makeNPC({...t,x:t.x-3.4},'person');}
 else makeNPC(t,Math.random()<.5?'dog':'person');
});
// Build the validated route list before any NPC spawner reads it.
// Previously this const was declared much later in the module, so Safari
// stopped execution with a temporal-dead-zone ReferenceError.
const routes=footpaths.filter(r=>spawnSafe(r.x,r.z)&&spawnSafe(r.tx,r.tz)&&Math.hypot(r.tx-r.x,r.tz-r.z)>2);
// Civilian routes follow actual footpath segments, not the road.
for(const segment of footpaths){
 if(Math.random()>(segment.density??.05)*1.45)continue;
 const f=.15+Math.random()*.7;
 const n=makeNPC({x:segment.x+(segment.tx-segment.x)*f,z:segment.z+(segment.tz-segment.z)*f,exact:true},'street');
 if(!n)continue;const a={x:segment.x,z:segment.z},b={x:segment.tx,z:segment.tz};
  if(!spawnSafe(a.x,a.z)||!spawnSafe(b.x,b.z)){scene.remove(n.mesh);npcs.splice(npcs.indexOf(n),1);continue;}
  n.route=segment;n.forward=Math.random()<.5;n.waitUntil=0;
}
// Seven additional ordinary street pedestrians, separate from route-based spawns.
const EXTRA_STREET_NPCS=7;
for(let i=0;i<EXTRA_STREET_NPCS&&routes.length;i++){
 const segment=routes[Math.floor(Math.random()*routes.length)],f=.12+Math.random()*.76;
 const n=makeNPC({x:segment.x+(segment.tx-segment.x)*f,z:segment.z+(segment.tz-segment.z)*f,exact:true},'street');
 if(n){n.route=segment;n.forward=Math.random()<.5;n.waitUntil=0;}
}
for(const t of targets.filter(t=>t.type==='bench'))if(Math.random()<.5){
 const n=makeNPC({x:t.x,z:t.z,exact:true},'bench');if(n){n.seated=true;n.seatX=t.x;n.seatZ=t.z;n.mesh.rotation.y=0;}
}
// Private-sector poor NPCs use khaki clothing and can trade with the player.
for(const [bx,bz] of [[12,29],[12,42],[12,55],[12,68],[28,18],[42,43],[58,57]])makeNPC({x:bx,z:bz,exact:true},'poor');
// More homeless residents cluster around the industrial dump and travel between bins.
for(const [bx,bz] of [[46,-33],[59,-34],[71,-33],[79,-27],[45,-23],[68,-18],[78,-36],[52,-39],[63,-39],[75,-40],[43,-28],[82,-31],[57,-16],[70,-16]]){const b=makeNPC({x:bx,z:bz,exact:true},'bum');if(b){b.wander=false;b.dumpResident=true;}}
// Three addicts frequent the GSK access apron and garage lane.
for(const [ax,az] of [[15,-53],[42,-53],[76,-53]]){const a=makeNPC({x:ax,z:az,exact:true},'addict');if(a){a.wander=true;a.wanderRepath=0;a.hp=a.maxHp=120;}}
// Two patrol officers. They roam near the main road and intervene in nearby fights.
for(const [px,pz] of [[-8,-20],[32,-8]]){const officer=makeNPC({x:px,z:pz,exact:true},'police');if(officer){officer.wander=true;officer.wanderRepath=0;officer.hp=officer.maxHp=100;}}
// Additional dogs concentrate around the dump and its large containers.
for(const [dx,dz] of [[45,-36],[60,-36],[72,-36],[80,-24],[46,-19],[68,-16],[80,-38],[55,-41],[75,-41],[43,-29]]){const dog=makeNPC({x:dx,z:dz,exact:true},'dog');if(dog)dog.wander=false;}
// Bin residents walk around the bin via waypoints, with pauses between trips.
for(const n of npcs.filter(n=>n.kind==='dog'||n.kind==='person')){
 const t=targets.filter(t=>t.type==='bin').reduce((best,t)=>!best||Math.hypot(t.x-n.x,t.z-n.z)<Math.hypot(best.x-n.x,best.z-n.z)?t:best,null);
 if(t){n.bin=t;n.binSide=n.x>=t.x?1:-1;n.binNext=performance.now()+20000+Math.random()*20000;n.binWay=[];}
}
// Two rival groups travel between bins; fighting is resolved at close range.
const bins=targets.filter(t=>['bin','smallbin','dumpbin'].includes(t.type));
for(const n of npcs.filter(n=>n.kind==='person')){
 n.faction=(n.bin&&bins.indexOf(n.bin)%2===0)?0:1;
 n.nextTravel=performance.now()+20000+Math.random()*20000;
 n.destination=null;
}
function startNpcFight(a,b,now){
 if(!a||!b||a===b||a.state==='dead'||b.state==='dead'||a.fightTarget||b.fightTarget)return;
 a.state=b.state='hostile';a.fightTarget=b;b.fightTarget=a;a.attackAt=b.attackAt=now+500;a.lastHit=b.lastHit=now;a.wanderGoal=b.wanderGoal=null;a.destination=b.destination=null;
}
function updateRivals(now,dt){
 const officers=npcs.filter(n=>n.kind==='police'&&n.state!=='dead');
 for(const cop of officers){
  const addict=npcs.filter(n=>n.kind==='addict'&&n.state!=='dead'&&Math.hypot(n.x-cop.x,n.z-cop.z)<14).sort((a,b)=>Math.hypot(a.x-cop.x,a.z-cop.z)-Math.hypot(b.x-cop.x,b.z-cop.z))[0];
  if(addict&&cop.fightTarget?.kind!=='addict'&&now>=(cop.addictCheck||0)){
   cop.addictCheck=now+1200;
   if(cop.fightTarget){const old=cop.fightTarget;old.fightTarget=null;if(old.state==='hostile')old.state='idle';}
   if(addict.fightTarget){const old=addict.fightTarget;old.fightTarget=null;if(old.state==='hostile')old.state='idle';}
   cop.fightTarget=null;addict.fightTarget=null;startNpcFight(cop,addict,now);
  }
  const aggressor=cop.fightTarget?.kind==='addict'?null:npcs.find(n=>n!==cop&&n.state==='hostile'&&n.fightTarget&&Math.hypot(n.x-cop.x,n.z-cop.z)<8);
  if(aggressor&&now>=(cop.interveneAt||0)){
   cop.interveneAt=now+5000;const old=aggressor.fightTarget;if(old)old.fightTarget=null;aggressor.fightTarget=null;startNpcFight(cop,aggressor,now);
  }
 }
 const bums=npcs.filter(n=>n.kind==='bum'&&n.state!=='dead');
 for(const b of bums){
  if(b.state==='hostile'||b.state==='flee')continue;
  if(!b.beggarTarget&&now>=(b.beggarRestUntil||0)){
   const pool=[...bins.filter(t=>t.type==='dumpbin'),...bins.filter(t=>t.type!=='dumpbin')];
   const choices=pool.filter(t=>t!==b.lastBeggarBin);const t=choices[Math.floor(Math.random()*choices.length)];
   if(t){b.beggarTarget=t;b.destination=t;}
  }
  if(b.beggarTarget){const t=b.beggarTarget;const bx=t.type==='dumpbin'?t.x+4.35:t.x+1.6,bz=t.type==='dumpbin'?t.z+2.35:t.z+1.6;if(moveNPC(b,bx,bz,1.0,dt)){b.lastBeggarBin=t;b.beggarTarget=null;b.destination=null;b.beggarRestUntil=now+2500+Math.random()*4500;}}
 }
 for(let i=0;i<bums.length;i++)for(let j=i+1;j<bums.length;j++){
  const a=bums[i],b=bums[j];if(Math.hypot(a.x-b.x,a.z-b.z)<1.55&&now>(a.meetCheck||0)&&now>(b.meetCheck||0)){
   a.meetCheck=b.meetCheck=now+8000;if(Math.random()<.5*(luckActive(now)?.7:1))startNpcFight(a,b,now);
  }
 }
 for(const b of bums){if(b.state==='hostile')continue;const passer=npcs.find(n=>n!==b&&['street','bench','person','poor'].includes(n.kind)&&n.state!=='dead'&&n.state!=='hostile'&&Math.hypot(n.x-b.x,n.z-b.z)<1.45);if(passer&&now>(b.passerCheck||0)){b.passerCheck=now+10000;if(Math.random()<.10*(luckActive(now)?.7:1))startNpcFight(b,passer,now);}}
 // Addicts occasionally provoke nearby NPCs; they do not initiate attacks on the player.
 for(const a of npcs.filter(n=>n.kind==='addict'&&n.state!=='dead'&&n.state!=='hostile')){
  const victim=npcs.find(v=>v!==a&&v.state!=='dead'&&v.state!=='hostile'&&v.kind!=='police'&&Math.hypot(v.x-a.x,v.z-a.z)<1.8);
  if(victim&&now>=(a.provokeCheck||0)){a.provokeCheck=now+9000;if(Math.random()<.10)startNpcFight(a,victim,now);}
 }
 // Micro-people only attack as a living group of two or three.
 for(const g of microGroups){const alive=g.members.filter(m=>m.state!=='dead'&&m.state!=='flee');if(!g.formed||g.scattered||alive.length<2||alive.length>3)continue;
  const targetsNear=npcs.filter(v=>['bum','poor','person','street','bench','dog'].includes(v.kind)&&v.state!=='dead'&&v.state!=='hostile'&&alive.some(m=>Math.hypot(v.x-m.x,v.z-m.z)<3.7));
  const target=targetsNear[0];if(target)for(const m of alive)if(!m.fightTarget&&Math.hypot(m.x-target.x,m.z-target.z)<4)startNpcFight(m,target,now);
 }
 // Dogs patrol away from a selected bin, then return; dump bins are weighted heavily.
 for(const dog of npcs.filter(n=>n.kind==='dog'&&n.state!=='dead')){
  if(dog.state==='hostile'||dog.state==='flee')continue;
  if(!dog.homeBin)dog.homeBin=[...bins.filter(t=>t.type==='dumpbin'),...bins].sort((a,b)=>Math.hypot(a.x-dog.x,a.z-dog.z)-Math.hypot(b.x-dog.x,b.z-dog.z))[0];
  const home=dog.homeBin;if(!home)continue;
  if(!dog.patrolGoal&&now>=(dog.patrolPause||0)){
   if(dog.patrolPhase==='away'){
    let roam=null;for(let tries=0;tries<24&&!roam;tries++){const gx=-84+Math.random()*168,gz=-82+Math.random()*164;if(spawnSafe(gx,gz)&&!blockedNPC(gx,gz))roam={x:gx,z:gz};}
    dog.patrolGoal=roam||{x:home.x+(home.type==='dumpbin'?4.4:0),z:home.z+(home.type==='dumpbin'?2.4:0)};
   }else{
    dog.patrolGoal={x:home.x+(home.type==='dumpbin'?4.4:0)+(Math.random()-.5)*2,z:home.z+(home.type==='dumpbin'?2.4:0)+(Math.random()-.5)*2};
   }
   dog.patrolPhase=dog.patrolPhase==='away'?'return':'away';
  }
  if(dog.patrolGoal&&moveNPC(dog,dog.patrolGoal.x,dog.patrolGoal.z,1.25,dt)){dog.patrolGoal=null;dog.patrolPause=now+2500+Math.random()*5000;}
  const guarded=bins.find(t=>Math.hypot(t.x-dog.x,t.z-dog.z)<7);
  if(guarded&&!dog.fightTarget){
   const prey=npcs.find(v=>v!==dog&&v.state!=='dead'&&v.state!=='hostile'&&Math.hypot(v.x-guarded.x,v.z-guarded.z)<6);
   if(prey&&now>(dog.biteCheck||0)){dog.biteCheck=now+4500;startNpcFight(dog,prey,now);}
  }
 }
 for(const n of npcs){const target=n.fightTarget;if(!target||n.state==='dead')continue;
  if(target.state==='dead'){n.fightTarget=null;n.state=n.kind==='micro'?'civilian':'idle';continue;}
  const d=Math.hypot(target.x-n.x,target.z-n.z);
  if(d>1.0)moveNPC(n,target.x,target.z,n.kind==='micro'?1.5:1.25,dt);
  else if(now>=(n.attackAt||0)){target.hp=Math.max(0,target.hp-(n.kind==='police'?35:n.kind==='micro'?7:n.kind==='dog'?12:n.kind==='addict'?10:10));n.attackAt=now+1250;
   if(target.hp<=0){defeatNPC(target,now,n);n.fightTarget=null;n.state=n.kind==='micro'?'civilian':'idle';}
  }
 }
}

function dropAt(a,b,k,amount){const offset=Math.random()*Math.PI*2;for(let i=0;i<24;i++){const angle=offset+i*Math.PI/12,r=1.35+(i%4)*.22,xx=a+Math.cos(angle)*r,zz=b+Math.sin(angle)*r;if(spawnSafe(xx,zz)&&Math.hypot(xx-x,zz-z)>0.7){pickup(xx,zz,k,amount);return;}}}
// Pickups are camera-facing sprites. Each item is rolled independently.
const pickups=[];
function pickup(x,z,item,amount=1){
 if(!spawnSafe(x,z))return;
 const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');
 g.fillStyle='rgba(25,27,25,.75)';g.beginPath();g.arc(32,32,25,0,Math.PI*2);g.fill();g.strokeStyle='#c9b58b';g.lineWidth=2;g.stroke();g.font='34px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';g.fillText(item==='cash'?'₽':(item==='copper'?'◉':items[item].icon),32,33);if(amount>1){g.font='bold 14px sans-serif';g.textAlign='right';g.textBaseline='bottom';g.fillStyle='#ffe9a8';g.fillText('×'+amount,59,61);}
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
 const sprite=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false}));sprite.position.set(x,.55,z);sprite.scale.set(.65,.65,1);scene.add(sprite);pickups.push({x,z,item,sprite,type:'pickup',taken:false,amount});
}
// Searchable containers now produce physical drops only after explicit interaction.
let nextLootTick=0;
function updateLoot(now){
 if(hp<=0)return;
 for(const p of pickups){if(p.taken||Math.hypot(p.x-x,p.z-z)>1.1)continue;p.taken=true;scene.remove(p.sprite);p.sprite.material.map.dispose();p.sprite.material.dispose();
  if(p.item==='cash'){const v=p.amount??(100+Math.floor(Math.random()*401));money+=v;notify('Подобрано: '+v+' ₽');}
  else if(p.item==='copper'){const v=p.amount??(100+Math.floor(Math.random()*301));copper+=v;notify('Подобрано: '+v+' г меди');}
  else{bag[p.item]=(bag[p.item]||0)+(p.amount||1);renderBag();notify('Подобрано: '+items[p.item].name+(p.amount>1?' ×'+p.amount:''));}
 }
 for(let i=pickups.length-1;i>=0;i--)if(pickups[i].taken)pickups.splice(i,1);
}
// Small pedestrians start separately, then gather near a shared waypoint.
const microGroups=[];
for(let i=0;i<2&&routes.length;i++){
 const group=[], anchor=routes[(i*7)%routes.length],count=2+(i%2);
 const len=Math.hypot(anchor.tx-anchor.x,anchor.tz-anchor.z)||1;
 const sideX=-(anchor.tz-anchor.z)/len,sideZ=(anchor.tx-anchor.x)/len;
 const g={members:group,anchor,formed:false};microGroups.push(g);
 for(let j=0;j<count;j++){
  const r=routes[(i*7+j*3)%routes.length],offset=(j-(count-1)/2)*1.0;
  const n=makeNPC({x:r.x+(r.tx-r.x)*.35,z:r.z+(r.tz-r.z)*.35,exact:true},'micro');
  if(n){n.route=anchor;n.forward=true;n.group=group;n.microGroup=g;n.groupOffset=offset;n.gatherX=anchor.x+sideX*offset;n.gatherZ=anchor.z+sideZ*offset;group.push(n);}
 }
}
// Street traffic uses two lanes, with wraparound at the map edges.
let lastCarHit=-Infinity;const traffic=[];const carColors=[0x8c5148,0x596d80,0xaaa18b,0x596a57,0x78667c];
const carBox=(parent,w,h,d,x,y,z,c)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshLambertMaterial({color:c,flatShading:true}));m.position.set(x,y,z);parent.add(m);};
for(let i=0;i<8;i++){const m=new T.Group(),c=carColors[i%carColors.length];carBox(m,1.65,.55,3.7,0,.58,0,c);carBox(m,1.4,.65,1.9,0,1.12,-.1,c);carBox(m,1.25,.4,.06,0,1.15,-1.08,0x354851);carBox(m,1.25,.4,.06,0,1.15,.88,0x354851);for(const a of [-.84,.84])for(const b of [-1.15,1.15])carBox(m,.2,.45,.55,a,.32,b,0x252828);const dir=i%2?1:-1;const lane=dir>0?-14:-10;const t={mesh:m,x:-78+i*22,z:lane,dir,speed:4+(i%3)*.7,minX:-84,maxX:84};m.rotation.y=dir>0?-Math.PI/2:Math.PI/2;scene.add(m);traffic.push(t);}

// Cars arrive, park for a while, then drive back out. Each bay has a stable ID.
const parkedCars=[];
function makeParkedCar(slot){
 const m=new T.Group(),c=carColors[Math.floor(Math.random()*carColors.length)];
 carBox(m,1.65,.55,3.7,0,.58,0,c);carBox(m,1.4,.65,1.9,0,1.12,-.1,c);
 carBox(m,1.25,.4,.06,0,1.15,-1.08,0x354851);carBox(m,1.25,.4,.06,0,1.15,.88,0x354851);
 for(const a of [-.84,.84])for(const b of [-1.15,1.15])carBox(m,.2,.45,.55,a,.32,b,0x252828);
 const approachZ=slot.z+(slot.kind==='fuel'?-0.5:slot.kind==='mall'?9:8);
 m.position.set(slot.x,0,approachZ);m.rotation.y=0;scene.add(m);
 const car={mesh:m,slot,approachZ,phase:'arriving',fromZ:approachZ,toZ:slot.z,motionStart:performance.now(),
  motionDuration:Math.max(500,Math.abs(approachZ-slot.z)/4.5*1000),until:Infinity};
 if(vehicleBlocked(car,approachZ)){scene.remove(m);return null;}
 return car;
}
let nextParkArrival=performance.now()+5000;
function updateParkedCars(now,dt){
 for(let i=parkedCars.length-1;i>=0;i--){
  const c=parkedCars[i];
  if(c.phase==='parked'&&now>=c.until){
   c.phase='leaving';c.fromZ=c.slot.z;c.toZ=c.approachZ;c.motionStart=now;
   c.motionDuration=Math.max(500,Math.abs(c.toZ-c.fromZ)/4.5*1000);c.mesh.rotation.y=Math.PI;
  }
  if(c.phase==='arriving'||c.phase==='leaving'){
   const p=Math.min(1,(now-c.motionStart)/c.motionDuration),e=p*p*(3-2*p),nextZ=c.fromZ+(c.toZ-c.fromZ)*e;
   if(vehicleBlocked(c,nextZ)){c.motionStart+=dt*1000;continue;}
   c.mesh.position.z=nextZ;
   if(p>=1){
    if(c.phase==='arriving'){c.phase='parked';c.until=now+45000+Math.random()*100000;}
    else{scene.remove(c.mesh);parkedCars.splice(i,1);}
   }
  }
 }
 if(now<nextParkArrival)return;
 nextParkArrival=now+9000+Math.random()*17000;
 const pool=[...parkingSpots,...fuelSpots],occupied=new Set(parkedCars.map(c=>c.slot.id));
 const free=pool.filter(s=>!occupied.has(s.id));if(!free.length)return;
 const slot=free[Math.floor(Math.random()*free.length)];
 if(Math.random()<(slot.kind==='fuel'?.72:.58)){const car=makeParkedCar(slot);if(car)parkedCars.push(car);}
}
function vehicleBlocked(car,nextZ){
 const cx=car.slot.x;
 return Math.abs(cx-x)<.83+.28&&Math.abs(nextZ-z)<1.85+.28||
  npcs.some(n=>n.state!=='dead'&&!n.seated&&Math.abs(cx-n.x)<.83+.35&&Math.abs(nextZ-n.z)<1.85+.35)||
  traffic.some(t=>Math.abs(cx-t.x)<.83+1.85+.1&&Math.abs(nextZ-t.z)<1.85+.83+.1)||
  parkedCars.some(o=>o!==car&&Math.abs(cx-o.mesh.position.x)<.83+.83+.1&&Math.abs(nextZ-o.mesh.position.z)<1.85+1.85+.1)||
  solids.some(o=>Math.abs(cx-o.x)<.83+o.w/2+.1&&Math.abs(nextZ-o.z)<1.85+o.d/2+.1);
}
function carBlocked(a,b){return traffic.some(t=>Math.abs(a-t.x)<1.85+.28&&Math.abs(b-t.z)<.83+.28)||parkedCars.some(t=>Math.abs(a-t.mesh.position.x)<.83+.28&&Math.abs(b-t.mesh.position.z)<1.85+.28);}
// Give civilians independent cross-district routes. They periodically choose a new safe destination.
for(const n of npcs){if(!n.seated&&!['bum','dog'].includes(n.kind)){n.wander=true;n.wanderGoal=null;n.wanderRepath=0;}}
function moveNPC(n,tx,tz,speed,dt){
 if(blockedNPC(n.x,n.z)){let found=false;for(let r=.25;r<=5&&!found;r+=.25)for(let i=0;i<16;i++){const a=i*Math.PI/8,xx=n.x+Math.cos(a)*r,zz=n.z+Math.sin(a)*r;if(Math.abs(xx)<88&&Math.abs(zz)<88&&!blockedNPC(xx,zz)&&!carBlocked(xx,zz)){n.x=xx;n.z=zz;found=true;break;}}if(!found)return false;}

 const dx=tx-n.x,dz=tz-n.z,d=Math.hypot(dx,dz);if(d<.08)return true;
 const step=Math.min(d,speed*dt),ux=dx/d,uz=dz/d;
 // Try the direct route, then a short detour around obstacles.
 const angles=[0,Math.PI/8,-Math.PI/8,Math.PI/4,-Math.PI/4,3*Math.PI/8,-3*Math.PI/8,Math.PI/2,-Math.PI/2,5*Math.PI/8,-5*Math.PI/8,3*Math.PI/4,-3*Math.PI/4,7*Math.PI/8,-7*Math.PI/8,Math.PI];
 for(const a of angles){const vx=ux*Math.cos(a)-uz*Math.sin(a),vz=ux*Math.sin(a)+uz*Math.cos(a),nx=n.x+vx*step,nz=n.z+vz*step;
  if(Math.abs(nx)<88&&Math.abs(nz)<88&&!blockedNPC(nx,nz)&&!blockedNPC(nx,n.z)&&!blockedNPC(n.x,nz)&&!carBlocked(nx,nz)&&safeRoadCross(n,nx,nz)){n.x=nx;n.z=nz;n.mesh.rotation.y=Math.atan2(-vx,-vz);return d<=step+.08;}}
 return false;
}
function updateNPC(now,dt){
 // A micro-people group makes one shared 50% aggression roll; if it succeeds, the whole group attacks.
 for(const g of microGroups){
  const alive=g.members.filter(m=>m.state!=='dead'&&m.state!=='flee');
  const near=alive.some(m=>Math.hypot(x-m.x,z-m.z)<4);
  if(!g.formed||g.scattered||alive.length<2||alive.length>3)continue;
  if(!near)g.playerAlerted=false;
  if(near&&!g.playerAlerted&&now>=(g.playerCheck||0)){
   g.playerCheck=now+10000;g.playerAlerted=true;
   if(Math.random()<.5*(luckActive(now)?.7:1))for(const m of alive){m.state='hostile';m.attackAt=now+700;m.lastSeen=now;m.lastHit=now;}
  }
 }
 for(const n of npcs){if(n.state==='dead'){const age=now-(n.deathAt||now);if(age<5000){n.x+=n.deathVx*dt;n.z+=n.deathVz*dt;n.deathVx*=Math.pow(.08,dt);n.deathVz*=Math.pow(.08,dt);n.deathVy-=12*dt;n.mesh.position.set(n.x,Math.max(-.25,n.deathVy* Math.min(age/1000,1.2)),n.z);n.mesh.rotation.z+=n.deathSpin*dt;n.mesh.rotation.x+=n.deathSpin*.55*dt;}else if(!n.deathHidden){n.mesh.visible=false;n.deathHidden=true;}if(now>=(n.respawnAt||Infinity))reviveNPC(n,now);continue;}
 if((activeTrader===n&&!$('tradepanel').hidden)||(n.playerInteraction&&Math.hypot(n.x-x,n.z-z)<3.5)){n.prevX=n.x;n.prevZ=n.z;continue;}else if(n.playerInteraction)n.playerInteraction=false;
 if(n.state==='flee'){const d=Math.hypot(n.x-x,n.z-z)||1;moveNPC(n,n.x+(n.x-x)/d*5,n.z+(n.z-z)/d*5,2.4,dt);if(now>n.fleeUntil)n.state='civilian';}
 if(n.kind==='micro'&&n.state==='civilian'&&n.microGroup&&!n.microGroup.formed){if(moveNPC(n,n.gatherX??n.microGroup.anchor.x,n.gatherZ??n.microGroup.anchor.z,1.1,dt))n.gathered=true;}
 if((n.state==='civilian'||n.state==='idle'||n.state==='peaceful')&&n.wander&&!n.seated&&(n.kind!=='micro'||n.microGroup?.formed)){
  if(!n.wanderGoal||now>(n.wanderRepath||0)){
   let candidate=null;for(let tries=0;tries<24&&!candidate;tries++){const gx=-86+Math.random()*172,gz=-84+Math.random()*168;if(spawnSafe(gx,gz)&&!blocked(gx,gz)&&!carBlocked(gx,gz)&&Math.abs(gz+12)>6)candidate={x:gx,z:gz};}
   if(candidate){n.wanderGoal=candidate;n.wanderRepath=now+12000+Math.random()*9000;}
  }
  if(n.wanderGoal&&moveNPC(n,n.wanderGoal.x,n.wanderGoal.z,.82+Math.random()*.25,dt)){n.wanderGoal=null;n.waitUntil=now+700+Math.random()*2600;}
 }
 if(n.state==='civilian'&&n.route&&!n.wander&&(n.kind!=='micro'||n.microGroup?.formed)){
  if(now>=n.waitUntil){const r=n.route,len=Math.hypot(r.tx-r.x,r.tz-r.z)||1,off=n.kind==='micro'?(n.groupOffset||0):0,sideX=-(r.tz-r.z)/len,sideZ=(r.tx-r.x)/len;const tx=(n.forward?r.tx:r.x)+sideX*off,tz=(n.forward?r.tz:r.z)+sideZ*off;
   if(moveNPC(n,tx,tz,1.15,dt)){n.forward=!n.forward;n.waitUntil=now+500+Math.random()*1200;}}
 }
 if(n.bin&&!n.wander&&n.state!=='hostile'&&n.state!=='peaceful'&&n.state!=='flee'&&!n.destination){
  const t=n.bin;
  if(!n.binWay.length&&now>=n.binNext){
   const s=n.binSide;n.binWay=[{x:t.x+s*1.65,z:t.z+1.65},{x:t.x+s*1.65,z:t.z-1.65},{x:t.x-s*1.65,z:t.z-1.65},{x:t.x-s*1.65,z:t.z+1.65}].filter(p=>!blocked(p.x,p.z));n.binSide=-s;n.binNext=now+20000+Math.random()*20000;
  }
  if(n.binWay.length&&moveNPC(n,n.binWay[0].x,n.binWay[0].z,.8,dt))n.binWay.shift();
 }
 let d=Math.hypot(x-n.x,z-n.z);
 if(n.state==='idle'&&d<5&&!n.inside){n.inside=true;if((n.kind==='dog'||n.kind==='bum')&&Math.random()<.5*(luckActive(now)?.7:1)){n.state='hostile';n.lastHit=now;notify(n.kind==='dog'?'Собака нападает!':'Бомж нападает!');}else if(!['beggar','poor','bum','dog','police','addict'].includes(n.kind)&&Math.random()<(n.garage?.5:.5)*(luckActive(now)?.7:1)){n.state='hostile';n.lastHit=now;notify('На тебя напали!');}else if(n.kind==='person'||n.kind==='poor'||n.kind==='bum'){n.state='peaceful';notify('Можно торговать');}}
 if(d>6)n.inside=false;
 if(n.state==='hostile'&&hp>0&&!n.fightTarget){if(n.lastHit===undefined)n.lastHit=now;if(now>=tripUntil&&d>3&&now-n.lastHit>20000){n.state=(n.kind==='person'||n.kind==='poor'||n.kind==='bum')?'peaceful':(n.kind==='street'||n.kind==='bench'||n.kind==='micro'?'civilian':'idle');n.inside=true;}else if(d>1.15){moveNPC(n,x,z,1.6,dt);}
 else if(now>=n.attackAt){if(now>=tripUntil)hp=Math.max(0,hp-(n.kind==='dog'?20:n.kind==='micro'?5:10)*(now<beerUntil?.5:1)*(outfit?.9:1));n.attackAt=now+1500;notify(hp?'Получен урон':'Персонаж повержен. Обнови страницу для перезапуска.');}
 if(n.state==='hostile')n.mesh.rotation.y=Math.atan2(n.x-x,n.z-z);
 }
 const moving=Math.hypot(n.x-n.prevX,n.z-n.prevZ)>.0001;
 n.walkPhase+=dt*(n.state==='hostile'?12:8);
 for(let li=0;li<n.limbs.length;li++){const {joint,phase}=n.limbs[li];const target=n.seated&&n.state==='civilian'&&!moving&&joint.position.y<1 ? 1.48 : (moving?Math.sin(n.walkPhase+phase)*.55:0);joint.rotation.x+=(target-joint.rotation.x)*Math.min(1,dt*12);if(n.fightTarget&&li>=2){joint.rotation.x+=Math.sin(now/95+li)*.48;joint.rotation.z+=(li%2?-.22:.22)*Math.sin(now/120);}const limb=n.limbs.find(l=>l.joint===joint);if(limb?.knee){const bend=n.seated&&n.state==='civilian'&&!moving?-1.48:0;limb.knee.rotation.x+=(bend-limb.knee.rotation.x)*Math.min(1,dt*12);}}
 n.prevX=n.x;n.prevZ=n.z;n.mesh.position.set(n.x,n.seated&&n.state==='civilian'?-.12:0,n.z);
 }
}
// Save persistent inventory and position locally; storage may be unavailable.
const saveKey='medny-dvor-save-059';
function saveGame(){try{localStorage.setItem(saveKey,JSON.stringify({x,z,yaw,pitch,hp,stamina,copper,money,boots,outfit,bag,slots,level,xp,points,upHP,upSt,upPower,ascension}));}catch(e){}}
function loadGame(){try{const v=JSON.parse(localStorage.getItem(saveKey));if(!v||typeof v!=='object')return;
 const num=(a,lo,hi,f)=>Number.isFinite(a)&&a>=lo&&a<=hi?a:f;
 if(Number.isFinite(v.x)&&Number.isFinite(v.z)&&!blocked(v.x,v.z)&&!carBlocked(v.x,v.z)){x=v.x;z=v.z;}
 level=Math.floor(num(v.level,1,10000,1));xp=num(v.xp,0,1e9,0);points=Math.floor(num(v.points,0,10000,0));upHP=Math.floor(num(v.upHP,0,1000,0));upSt=Math.floor(num(v.upSt,0,1000,0));upPower=Math.floor(num(v.upPower,0,1000,0));ascension=Math.floor(num(v.ascension,0,100,0));
 yaw=num(v.yaw,-1e6,1e6,0);pitch=num(v.pitch,-1.3,1.3,0);hp=num(v.hp,1,maxHP(),100);stamina=num(v.stamina,0,maxSt(),100);copper=num(v.copper,0,1e9,0);money=num(v.money,0,1e9,0);boots=v.boots===true;outfit=v.outfit===true;
 for(const k of Object.keys(bag))bag[k]=Math.floor(num(v.bag?.[k],0,1e6,0));
 if(Array.isArray(v.slots))for(let i=0;i<3;i++)slots[i]=Object.hasOwn(items,v.slots[i])&&bag[v.slots[i]]?v.slots[i]:null;
 }catch(e){}}
loadGame();renderBag();renderStats();
for(const [id,key] of [['uphealth','hp'],['upstamina','st'],['uppower','power']])$(id).onclick=()=>{if(!points)return;points--;if(key==='hp'){upHP++;hp+=20;}if(key==='st'){upSt++;stamina+=10;}if(key==='power')upPower++;renderStats();saveGame();};
let lastSave=0,deadShown=false;
addEventListener('pagehide',saveGame);
function respawn(){x=35;z=78;if(blocked(x,z)){for(let r=1;r<20;r++){if(!blocked(35+r,78)){x=35+r;break;}}}hp=maxHP();stamina=maxSt();poisonUntil=energyUntil=beerUntil=tripUntil=0;lastExertion=-Infinity;deadShown=false;$('death').hidden=true;saveGame();notify('Ты снова в игре');}
$('respawn').onclick=respawn;
let lastShopZone=null;let last=performance.now(),diag=0;function frame(now){let dt=Math.min((now-last)/1000,.1);last=now;let a=moveX+(keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0),b=moveY+(keys.has('KeyS')?1:0)-(keys.has('KeyW')?1:0);let n=Math.max(1,Math.hypot(a,b));a/=n;b/=n;let moving=Math.hypot(a,b)>.05,run=moving&&(sprinting||keys.has('ShiftLeft')||keys.has('ShiftRight'))&&(stamina>0||now<energyUntil||now<tripUntil);
const staminaMax=now<poisonUntil?40:maxSt();if(now<tripUntil)stamina=staminaMax;stamina=Math.min(stamina,staminaMax);
if(run){if(now>=energyUntil&&now>=tripUntil)stamina=Math.max(0,stamina-18*dt);lastExertion=now;}else if(now-lastExertion>=3000){stamina=Math.min(staminaMax,stamina+15*dt);}
let speed=(run?7.2:3.5)*(boots?1.2:1);let dx=(Math.cos(yaw)*a+Math.sin(yaw)*b)*speed*dt,dz=(-Math.sin(yaw)*a+Math.cos(yaw)*b)*speed*dt;if(hp>0){const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.2));for(let i=0;i<steps;i++){const nx=x+dx/steps,nz=z+dz/steps;if(!blocked(nx,z)&&!carBlocked(nx,z)&&!npcBlocked(nx,z))x=nx;if(!blocked(x,nz)&&!carBlocked(x,nz)&&!npcBlocked(x,nz))z=nz;}}updateParkedCars(now,dt);for(const t of traffic){t.x+=t.dir*t.speed*dt;if(t.x>t.maxX)t.x=t.minX;if(t.x<t.minX)t.x=t.maxX;t.mesh.position.set(t.x,0,t.z);const hitTraffic=Math.abs(x-t.x)<1.85+.28&&Math.abs(z-t.z)<.83+.28;if(hp>0&&hitTraffic){if(now>=tripUntil&&now-lastCarHit>1500){hp=Math.max(0,hp-30);lastCarHit=now;notify("Наезд: −30 HP");}const side=z>=t.z?1:-1;const nz=t.z+side*1.14;if(!blocked(x,nz)&&!carBlocked(x,nz)&&!npcBlocked(x,nz))z=nz;}}
for(const g of microGroups)if(!g.formed&&g.members.length&&g.members.every(n=>n.gathered||n.state==='dead'))g.formed=true;updateRivals(now,dt);updateNPC(now,dt);updateLoot(now);if(hp<=0&&!deadShown){deadShown=true;$('death').hidden=false;$('bagpanel').hidden=true;$('tradepanel').hidden=true;}if(hp>0&&now-lastSave>5000){saveGame();lastSave=now;}kickView.visible=now<kickUntil;if(kickView.visible){const t=(kickUntil-now)/450;kickView.position.set(0,-.18*(1-Math.sin(t*Math.PI)), -.24*Math.sin(t*Math.PI));}camera.position.set(x,1.65,z);camera.rotation.set(pitch,yaw,0,'YXZ');current=null;let best=2.7;for(const t of targets){let vx=t.x-x,vz=t.z-z,d=Math.hypot(vx,vz);if(d<best&&(['store','beerstore','clothesstore','pharmacy'].includes(t.type)||(-Math.sin(yaw)*vx-Math.cos(yaw)*vz)/Math.max(d,.01)>.75)){current=t;best=d}}const poor=npcs.find(n=>n.kind==='poor'&&n.state!=='dead'&&Math.hypot(n.x-x,n.z-z)<2.7);
 if(poor)current={type:'poor',npc:poor};
 const bum=npcs.find(n=>n.kind==='bum'&&n.state!=='dead'&&Math.hypot(n.x-x,n.z-z)<2.7);
 if(bum&&!poor)current={type:'bum',npc:bum};const trader=npcs.find(n=>(n.kind==='person'||n.kind==='bum')&&n.state!=='dead'&&!n.tradeClosed&&Math.hypot(n.x-x,n.z-z)<2.7&&(-Math.sin(yaw)*(n.x-x)-Math.cos(yaw)*(n.z-z))/Math.max(.01,Math.hypot(n.x-x,n.z-z))>.65);if(trader&&!poor&&!bum)current={type:'trader',npc:trader};const cigaretteGiver=npcs.find(n=>['street','bench'].includes(n.kind)&&n.state!=='dead'&&Math.hypot(n.x-x,n.z-z)<2.5&&(-Math.sin(yaw)*(n.x-x)-Math.cos(yaw)*(n.z-z))/Math.max(.01,Math.hypot(n.x-x,n.z-z))>.55);if(cigaretteGiver&&!poor&&!bum&&!trader)current={type:'askcig',npc:cigaretteGiver};for(const p of pickups){if(p.taken)continue;const d=Math.hypot(p.x-x,p.z-z);}for(const n of npcs){if(n.kind==='micro'&&n.state==='civilian'&&!n.robbed&&Math.hypot(n.x-x,n.z-z)<2){current={type:'micro',npc:n};break;}}if(!$('tradepanel').hidden){const n=activeTrader;if(!n||n.state==='dead'||Math.hypot(n.x-x,n.z-z)>3.5){$('tradepanel').hidden=true;activeTrader=null;notify('Торг прерван');}}else activeTrader=null;const shopType=['store','beerstore','clothesstore','pharmacy'].includes(current?.type)?current.type:null;if(shopType&&lastShopZone!==shopType){openBag(shopType==='clothesstore'?'clothes':shopType==='pharmacy'?'pharmacy':true);lastShopZone=shopType;}if(!shopType){if(lastShopZone&&shopOpen){$('bagpanel').hidden=true;shopOpen=false;}$('shopitems').hidden=true;lastShopZone=null;}$('interact').textContent=current?.type==='pickup'?'Подобрать':current?.type==='askcig'?'Попросить сигарету':current?.type==='micro'?'Ограбить':['trader','poor','bum'].includes(current?.type)?'Торг':current?.type==='bench'?'Осмотреть':['bin','smallbin','dumpbin','shed','garage'].includes(current?.type)?(current.searched?'Уже обыскано':'Обыскать'):current?.type==='buyer'?'Продать медь':current?.type==='store'||current?.type==='beerstore'?'Пиво и энергетики':current?.type==='clothesstore'?'Одежда и берцы':current?.type==='pharmacy'?'Аптека' :'Действие';action.hidden=true;action.textContent=current?.type==='buyer'?'Продать медь':current?.type==='store'||current?.type==='beerstore'?'Открыть магазин':current?.type==='clothesstore'?'Открыть одежду':current?.searched?'Уже обыскано':'Обыскать';updateHUD(now);if(now-diag>1000){diag=now;hint.textContent='v0.6.21 · Нажми на полосы здоровья, чтобы открыть инвентарь';}canvas.style.filter=now<tripUntil?`hue-rotate(${Math.round(100+65*Math.sin(now/700))}deg) saturate(2.1) contrast(1.15)`:'none';renderer.render(scene,camera);requestAnimationFrame(frame)}requestAnimationFrame(frame);
