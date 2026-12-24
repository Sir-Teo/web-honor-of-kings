import * as T from './lib/three.module.min.js'
import {linearValue,particleFrame} from './particle-frame.js'
import {effectPool} from './effect-pool.js'
import {particleBatch} from './particle-batch.js'
import {linked,linkWarning,linkStart,linkInterval} from './starburst.js'

export async function starburstEffects(scene,game,camera){
  const loader=new T.TextureLoader()
  const map=name=>loader.loadAsync('assets/starburst-'+name+'.png')
  const [layers,line,ray,glow]=await Promise.all([
    fetch('assets/starburst.json').then(r=>r.json()),map('line'),map('ray'),
    game.settings.quality!=='eco'&&map('glow')
  ])
  return starburstBatches(scene,game,camera,layers,line,ray,glow)
}

// A single line draw can contain both teams in a recording, each with
// its own width, gradient and scroll phase. Sample every gradient stop.
function stops(layer){
  const {color,opacity,tint,width}=layer
  const keys=new Set([0,1,...color.map(k=>k[0]),...opacity.map(k=>k[0])])
  return [...keys].sort((a,b)=>a-b).map(k=>({
    k,half:width/2,r:tint[0]*linearValue(color,k,1),g:tint[1]*linearValue(color,k,2),
    b:tint[2]*linearValue(color,k,3),alpha:tint[3]*linearValue(opacity,k)
  }))
}

export function starburstBatches(scene,game,camera,data,line,ray,glow){
  const {green,amber}=data
  line.wrapS=ray.wrapS=T.RepeatWrapping
  ray.offset.x=data.ray.offset
  const links=particleBatch(scene,'Starburst link',line,{additive:true,depthTest:green.depthTest,capacity:12})
  const lights=glow&&particleBatch(scene,'Starburst glow',glow,{additive:true,depthTest:data.glow.depthTest})
  const rays=effectPool(scene,data.ray.part,ray,{depthTest:data.ray.depthTest,blending:T.AdditiveBlending})
  const normal=new T.Vector3(),view=new T.Vector3(),center=new T.Vector3()
  const sections=new Map([[green,stops(green)],[amber,stops(amber)]])

  function tether(u,point,elevation,t,reduced){
    const a=u.link.ally,from=point(u),to=point(a)
    const layer=Math.hypot(u.x-a.x,u.y-a.y)>=linkWarning?amber:green
    const age=t-linkStart(u.link),y=1+elevation(u,t)
    const dx=to.x-from.x,dz=to.y-from.y,dy=1+elevation(a,t)-y
    view.set(0,0,1).applyQuaternion(camera.quaternion)
    normal.set(dx,dy,dz).cross(view)
    if(normal.lengthSq()<1e-10)return
    normal.normalize()
    const offset=layer.offset+layer.start-(reduced?0:age*layer.speed%1)
    let previous
    for(const p of sections.get(layer)){
      p.x=from.x+p.k*dx;p.y=y+p.k*dy;p.z=from.y+p.k*dz
      p.u=p.k+offset
      if(previous)links.strip(previous,p,normal.x,normal.z,normal.y)
      previous=p
    }
    if(reduced||!lights)return
    // Two sparks leave the midpoint and arrive on the next healing tick.
    const phase=1-(u.link.next-t)/linkInterval
    const tint=layer===amber?[255,207,87]:[155,255,217]
    for(const k of [.5-.5*phase,.5+.5*phase]){
      center.set(from.x+k*dx,y+k*dy,from.y+k*dz)
      lights.add(center,camera.quaternion,.8,.8,0,tint,.85)
    }
  }

  function pulse(u,point,lift,t){
    const event=u.starPulse
    if(!event||event.life!==u.life||!event.hp&&!event.mana)return
    const age=t-event.at
    const {ray,glow}=data
    const f=particleFrame(ray,age),light=lights&&particleFrame(glow,age)
    if(!f&&!light)return
    const p=point(u),mana=!event.hp
    if(f){
      // Both additive particle materials use a 2× tint multiplier.
      const mesh=rays.take(Math.min(1,2*f.alpha*ray.tint[3]))
      const [r,g,b]=mana?[70,172,255]:f.rgb
      mesh.material.color.setRGB(r/255,g/255,b/255,T.SRGBColorSpace)
      mesh.position.set(p.x,lift+(lights?ray.height:ray.ecoHeight),p.y)
      mesh.quaternion.fromArray(ray.rotation)
      mesh.scale.set(f.width*ray.scale[0],f.height*ray.scale[1],1)
    }
    if(light){
      center.set(p.x,lift+glow.height,p.y)
      const rgb=mana?[72,162,255]:light.rgb.map((v,i)=>v*glow.tint[i])
      lights.add(center,camera.quaternion,light.width,light.height,0,rgb,2*light.alpha*glow.tint[3])
    }
  }

  return (hidden,visible,point,reduced,elevation)=>{
    const t=game.time
    for(const u of game.heroes){
      if(!u.hp||hidden.has(u)||!game.replay&&u.team!==game.player.team)continue
      if(u.link&&linked(u)&&!hidden.has(u.link.ally)&&(visible(u)||visible(u.link.ally)))
        tether(u,point,elevation,t,reduced)
      if(!reduced&&u.starPulse&&visible(u))pulse(u,point,elevation(u,t),t)
    }
    links.finish()
    rays.finish()
    if(lights)lights.finish()
  }
}
