import * as T from 'three'
import {createWorld} from '../public/world.js'

// Reuse a single context even when the learner opens all 100 rooms in sequence.
let renderer
const radians=Math.PI/180
const initialAngle=Math.atan2(8,10)
const radius=Math.hypot(8,10)
export function mountStage(host,course,pins,done,paused,onLost){
 const scene=new T.Scene()
 const camera=new T.OrthographicCamera(-6,6,5,-5,.1,60)
 if(!renderer){
  const canvas=document.createElement('canvas')
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true})
  if(!context)throw new Error('WebGL2 unavailable')
  renderer=new T.WebGLRenderer({canvas,context,antialias:true,alpha:true})
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
 }
 const canvas=renderer.domElement
 canvas.setAttribute('aria-hidden','true')
 canvas.className='model3d'
 host.prepend(canvas)
 const key=new T.DirectionalLight(0xfff5e8,2.2)
 key.position.set(4,8,5)
 key.castShadow=true
 key.shadow.mapSize.set(1024,1024)
 Object.assign(key.shadow.camera,{left:-5.8,right:5.8,bottom:-5.8,top:5.8,near:.2,far:24})
 key.shadow.normalBias=.025
 key.shadow.bias=-.0004
 scene.add(new T.HemisphereLight(0xffffff,0xd0dfff,2.07),key)
 const world=createWorld(T,course.track,course.id)
 scene.add(world.group)
 const shadow=new T.Mesh(new T.PlaneGeometry(35,35),new T.ShadowMaterial({opacity:.12,color:0x2246a1}))
 shadow.rotation.x=-Math.PI/2
 shadow.position.y=-.11
 shadow.receiveShadow=true
 scene.add(shadow)
 let angle=initialAngle,zoom=1,w=0,h=0,frame,clock=0,prev=performance.now(),disposed=false
 const temp=new T.Vector3()
 function placePins(){
  const projected=world.pins.map(point=>{
   const p=temp.copy(point).project(camera)
   return {x:Math.max(26,Math.min(w-26,(1+p.x)*w/2)),y:Math.max(25,Math.min(h-30,(1-p.y)*h/2-9))}
  })
  // When two objects overlap from the chosen angle, keep both buttons selectable.
  for(let i=1;i<3;i++){
   const p=projected[i]
   for(let k=0;k<5;k++){
    if(!projected.slice(0,i).some(q=>Math.hypot(q.x-p.x,q.y-p.y)<49))break
    if(p.y>78)p.y-=51
    else p.x+=p.x>w/2?-51:51
   }
  }
  pins.forEach((b,i)=>{
   b.style.left=projected[i].x+'px'
   b.style.top=projected[i].y+'px'
  })
 }
 function paint(){
  if(disposed||!w||!h)return
  const width=Math.max(11.1,8.3*w/h)/zoom
  camera.left=-width/2
  camera.right=width/2
  camera.top=width*h/w/2
  camera.bottom=-camera.top
  camera.position.set(radius*Math.sin(angle),8.7,radius*Math.cos(angle))
  camera.lookAt(0,1.08,0)
  camera.updateProjectionMatrix()
  world.animate(clock,done)
  renderer.render(scene,camera)
  placePins()
  host.dataset.angle=angle.toFixed(4)
  host.dataset.zoom=zoom.toFixed(2)
  host.dataset.view='3d'
 }
 function tick(now){
  if(disposed||paused)return
  if(now-prev>40&&!document.hidden){
   clock+=Math.min((now-prev)*.001,.1)
   prev=now
   paint()
  }
  frame=requestAnimationFrame(tick)
 }
 function resize(){
  const x=host.clientWidth,y=host.clientHeight
  if(x===w&&y===h)return
  w=x;h=y
  renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1))
  renderer.setSize(w,h,false)
  paint()
 }
 function dispose(){
  if(disposed)return
  disposed=true
  cancelAnimationFrame(frame)
  observer.disconnect()
  canvas.removeEventListener('webglcontextlost',lost)
  canvas.remove()
  key.shadow.dispose()
  const materials=new Set()
  scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();materials.add(o.material)}})
  for(const m of materials)m.dispose()
  renderer.renderLists.dispose()
 }
 function lost(){dispose();renderer.dispose();renderer=null;onLost()}
 const observer=new ResizeObserver(resize)
 canvas.addEventListener('webglcontextlost',lost)
 observer.observe(host)
 resize()
 if(!paused)frame=requestAnimationFrame(tick)
 return {dispose,paint,rotate(dx){angle+=dx;paint()},
  zoom(d){zoom=Math.max(.75,Math.min(1.43,zoom+d));paint()},
  reset(){angle=initialAngle;zoom=1;paint()},
  pause(v){
   paused=v
   cancelAnimationFrame(frame)
   if(!paused){prev=performance.now();frame=requestAnimationFrame(tick)}
   paint()
  }}
}
