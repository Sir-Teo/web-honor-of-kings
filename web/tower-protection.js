import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {canvasStage} from './canvas-stage.js'
import {particleFrame} from './particle-frame.js'
import {groundAspect} from './terrain.js'
import {towerDivers,towerPenalty} from './structures.js'

// Use the same three meshes and scrolling material on both rendering paths.
// Canvas draws the aura once per phase, then shares it across all divers.
export async function towerProtection(scene,game,tex,quality,flat){
  const [data,ground,glow,ray,mask,light]=await Promise.all([
    fetch('assets/tower-protection.json').then(r=>r.json()),
    ...['tower-glow_andi','level-glow_shan','tower-Qiliu','tower-mask','tower-flare'].map(tex)
  ])
  const root=new T.Group()
  root.name='TowerProtection'
  scene.add(root)
  const aura=new T.Group()
  aura.name='TowerProtection_Buff_RuoHua'
  aura.scale.fromArray(data.rootScale).multiplyScalar(2.35)
  aura.quaternion.fromArray(data.rootRotation)
  root.add(aura)
  const options={blending:T.AdditiveBlending}
  const {Qiliu,flare}=data
  ray.wrapS=ray.wrapT=T.RepeatWrapping
  ray.repeat.fromArray(Qiliu.repeat)
  mask.colorSpace=T.NoColorSpace
  for(const [part,map] of [[data.glow_andi,ground],[data.Glow_Add,glow],[Qiliu,ray]]){
    const m=effectPool(aura,part.mesh,map,{...options,alphaMap:map===ray?mask:null}).take()
    m.position.fromArray(part.position)
    m.scale.fromArray(part.scale).multiplyScalar(part.size||1)
    m.quaternion.fromArray(part.rotation)
    // The halo's plane faces the ground in the battle view.
    if(map===glow)m.rotateX(-Math.PI/2)
    const [r,g,b,a]=part.startColor||[1,1,1,1]
    const [red,green,blue,alpha]=part.color
    m.material.color.setRGB(r*red,g*green,b*blue).multiplyScalar(part.intensity)
    m.material.opacity=Math.min(1,alpha*a*1.45)
  }
  const pulses=effectPool(root,flare.mesh,light,{...options,depthTest:false})
  const towers=new Map()
  const copies=[aura]
  const camera=new T.OrthographicCamera(-3,3,3,-3,.1,40)
  camera.position.set(0,10*groundAspect,10*Math.sqrt(1-groundAspect**2))
  camera.lookAt(0,0,0)
  let stamp,auraPhase,resolution=1
  function paint(ctx,obj,x,y,s,phase){
    // The ground and halo stay fixed. Only the final ray layer scrolls.
    stamp??=canvasStage(quality,false,aura.children.slice(0,2))
    stamp.setSize(72,72,false,resolution)
    // Several display frames can share a simulation tick. The flare
    // uses this same canvas, so drawing it invalidates the cached aura.
    if(phase==null||phase!==auraPhase){
      stamp.render(obj,camera)
      auraPhase=phase
    }
    ctx.drawImage(stamp.domElement,x-3*s,y-3*s,6*s,6*s)
  }
  function draw(hidden,visible,reduced,ctx,screen,s,scale=1){
    const t=game.time
    const phase=reduced?0:t
    // Scroll values are in hundredths of a repeat per second here.
    ray.offset.set(phase*Qiliu.scroll[0]/100,phase*Qiliu.scroll[1]/100)
    if(flat){
      if(resolution!==scale){
        resolution=scale
        auraPhase=undefined
      }
      ctx.save()
      ctx.globalCompositeOperation='lighter'
    }
    let used=0
    for(const u of game.heroes){
      if(hidden.has(u)||!visible(u)||!towerPenalty(game,u))continue
      if(flat){
        const [x,y]=screen(u)
        paint(ctx,aura,x,y,s,phase)
      }else{
        if(!copies[used]){
          copies[used]=aura.clone()
          root.add(copies[used])
        }
        const current=copies[used]
        current.visible=true
        current.position.set(u.x,.12,u.y)
      }
      used++
    }
    if(!flat)for(let i=used;i<copies.length;i++)copies[i].visible=false
    for(const d of game.defenses){
      if(d.kind!=='tower')continue
      const count=towerDivers(game,d)
      if(!count){towers.delete(d);continue}
      let state=towers.get(d)
      if(!state||state.count<count){
        state={count,start:reduced?-Infinity:t}
        towers.set(d,state)
      }
      state.count=count
      if(reduced){state.start=-Infinity;continue}
      if(!visible(d))continue
      const frame=particleFrame(flare.particle,t-state.start)
      if(!frame)continue
      const m=pulses.take(frame.alpha)
      m.quaternion.copy(camera.quaternion)
      m.scale.setScalar(frame.width*4.5)
      const [r,g,b]=flare.color
      m.material.color.setRGB(r*frame.rgb[0],g*frame.rgb[1],b*frame.rgb[2]).multiplyScalar(flare.intensity/255)
      if(flat)paint(ctx,m,...screen(d,3.8),s)
      else m.position.set(d.x,3.8,d.y)
    }
    pulses.finish()
    if(flat)ctx.restore()
  }
  function dispose(){
    stamp?.dispose()
    root.parent?.remove(root)
    root.traverse(m=>{
      if(!m.isMesh&&!m.isSprite)return
      if(m.isMesh)m.geometry.dispose()
      m.material.map?.dispose()
      if(m.material.alphaMap!==m.material.map)m.material.alphaMap?.dispose()
      m.material.dispose()
    })
  }
  return {draw,hide(){root.visible=false},dispose}
}
