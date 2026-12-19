import * as T from './lib/three.module.min.js'
import {inSight} from './vision.js'
import {winterInterval,winterPulses} from './zhaojun.js'

function pool(scene,data,map,bolt){
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(data.position,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(data.uv,2))
  geometry.setIndex(data.index)
  map.colorSpace=T.SRGBColorSpace
  const material=new T.MeshBasicMaterial({
    map,side:T.DoubleSide,transparent:true,depthWrite:false,
    blending:bolt?T.AdditiveBlending:T.NormalBlending,opacity:bolt?1:.82
  })
  const meshes=[]
  let used=0
  return {
    take(){
      if(used===meshes.length){
        const mesh=new T.Mesh(geometry,material)
        mesh.name=data.name
        scene.add(mesh)
        meshes.push(mesh)
      }
      const mesh=meshes[used++]
      mesh.visible=true
      return mesh
    },
    finish(){
      for(let i=used;i<meshes.length;i++)meshes[i].visible=false
      used=0
    }
  }
}

// The APK icicle points down its local Y axis. Its tip contacts the target
// at each damage pulse, then the shard sinks into the ground.
export function fallPhase(age){
  const n=Math.floor((age+.32)/winterInterval)
  if(n<0||n>=winterPulses)return null
  const dt=age-n*winterInterval
  if(dt>.14)return null
  const k=Math.min(1,1+dt/.32)
  return {height:7*(1-k*k),scale:Math.max(0,1-Math.max(0,dt)/.14),pulse:n}
}

export async function winterEffects(scene,game){
  const loader=new T.TextureLoader()
  const [data,boltMap,iceMap]=await Promise.all([
    fetch('assets/winter.json').then(r=>r.json()),
    loader.loadAsync('assets/winter-bolt.png'),loader.loadAsync('assets/winter-ice.png')
  ])
  const bolts=pool(scene,data.bolt,boltMap,true),ice=pool(scene,data.ice,iceMap,false)
  const forward=new T.Vector3(-1,0,0),direction=new T.Vector3()
  return (hidden,visible)=>{
    const t=game.time,team=game.player.team
    for(const shot of game.shots){
      if(shot.u.hero?.id!==152||!visible(shot)||!inSight(game,shot,team))continue
      const dx=shot.v.x-shot.x,dy=shot.v.y-shot.y,d=Math.hypot(dx,dy)||1
      const offset=(shot.offset||0)*Math.min(.66,d*.27)
      const mesh=bolts.take()
      mesh.position.set(shot.x-dy/d*offset,1.48+offset*.48,shot.y+dx/d*offset)
      mesh.quaternion.setFromUnitVectors(forward,direction.set(dx/d,0,dy/d))
      mesh.scale.setScalar(shot.ice?1.84:1.45)
    }
    for(const u of game.units){
      if(!(u.frozen>t)||hidden.has(u)||!visible(u))continue
      const size=(u.hero?1:.64)*Math.min(1,(u.frozen-t)*6)
      for(let i=0;i<5;i++){
        const a=i*2*Math.PI/5,mesh=ice.take()
        mesh.position.set(u.x+.62*Math.sin(a)*size,.7*size,u.y+.62*Math.cos(a)*size)
        mesh.rotation.set(.27,a,0,'YXZ')
        mesh.scale.set(1.6*size,(i%2?1.45:1.1)*size,1.6*size)
      }
    }
    for(const f of game.fx){
      if(f.kind!=='winter'||!visible(f.p)||f.caster.life!==f.life)continue
      const phase=fallPhase(t-f.start)
      if(!phase)continue
      const landed=f.pulse===phase.pulse
      const candidates=landed?f.impacts:game.enemies(f.caster,f.r,f.p)
      for(const point of candidates){
        const u=landed?point.unit:point
        if(!u.hp||hidden.has(u)||!visible(point)||u.kind==='tower'||u.kind==='base'||u.invulnerable>t)continue
        const mesh=ice.take(),size=(u.hero||u.boss?1.05:.7)*phase.scale
        mesh.position.set(point.x,phase.height+1.34*size,point.y)
        mesh.rotation.set(0,phase.pulse*2.4,0)
        mesh.scale.set(size*1.5,size,size*1.5)
      }
    }
    bolts.finish()
    ice.finish()
  }
}
