import * as T from 'https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js';
import {buildWorld} from './world.js?v=052';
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

let current=null;action.addEventListener('click',()=>{if(current){hint.textContent='Контейнер осмотрен. Механика появится позже.';setTimeout(()=>hint.textContent='Левая половина: движение · правая: обзор',2500)}});
let last=performance.now(),diag=0;function frame(now){let dt=Math.min((now-last)/1000,.1);last=now;let a=moveX+(keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0),b=moveY+(keys.has('KeyS')?1:0)-(keys.has('KeyW')?1:0);let n=Math.max(1,Math.hypot(a,b));a/=n;b/=n;let dx=(Math.cos(yaw)*a+Math.sin(yaw)*b)*3.5*dt,dz=(-Math.sin(yaw)*a+Math.cos(yaw)*b)*3.5*dt;if(!blocked(x+dx,z))x+=dx;if(!blocked(x,z+dz))z+=dz;camera.position.set(x,1.65,z);camera.rotation.set(pitch,yaw,0,'YXZ');current=null;let best=2.7;for(const t of targets){let vx=t.x-x,vz=t.z-z,d=Math.hypot(vx,vz);if(d<best&&(-Math.sin(yaw)*vx-Math.cos(yaw)*vz)/Math.max(d,.01)>.75){current=t;best=d}}action.hidden=!current;action.textContent='Обыскать';if(now-diag>300){diag=now;hint.textContent=`v0.5.2 · X ${x.toFixed(1)} Z ${z.toFixed(1)} · джойстик ${Math.hypot(moveX,moveY).toFixed(1)} · ${blocked(x,z)?'внутри объекта':'свободно'}`;}renderer.render(scene,camera);requestAnimationFrame(frame)}requestAnimationFrame(frame);
