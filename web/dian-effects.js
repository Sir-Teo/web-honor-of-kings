import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {inSight} from './vision.js'
import {dianWave,dianFade,stompFracture,stompShock} from './dian-motion.js'
import {loadSwings} from './weapon-swings.js'

export async function dianPools(scene,quality){
  const loader=new T.TextureLoader()
  const [swings,data,trail,glow,ray,ground]=await Promise.all([
    loadSwings(scene,129,quality,loader).catch(console.warn),
    fetch('assets/dian-wei.json').then(r=>r.json()),
    ...['arthur-trail','ember','arthur-charge','slam-crater'].map(k=>loader.loadAsync('assets/'+k+'.png'))
  ])
  const pools=swings?{swings}:{}
  for(const [name,map] of Object.entries({axe:glow,rush:trail,aura:glow,charge:ray,cleave:trail,swing:trail,fracture:ground,shock:trail,burst:glow})){
    pools[name]=effectPool(scene,data[name],map,{blending:T.AdditiveBlending})
  }
  return pools
}

export async function dianEffects(scene,game){
  const pools=await dianPools(scene,game.settings?.quality)
  function place(name,p,y,yaw,size,opacity){
    const mesh=pools[name].take(opacity)
    mesh.position.set(p.x,y,p.y)
    mesh.rotation.set(-Math.PI/2,yaw,0,'YXZ')
    mesh.scale.setScalar(size)
    return mesh
  }
  return (hidden,visible,models,displayPoint=u=>u,reduced=false,now=game.time)=>{
    const t=game.time
    for(const u of game.heroes){
      if(u.hero.id!==129||!u.hp||hidden.has(u)||!visible(u))continue
      if(!reduced)pools.swings?.battle(u,t,now,displayPoint(u))
      const body=models.get(u),motion=u.dianMotion
      const leap=motion&&u.action==='Spell3'
      const bone=body?.axe
      if(bone&&(u.empowered>t||u.fury>t||motion)){
        const blade=pools.axe.take(.8+.2*Math.sin(t*12))
        bone.updateWorldMatrix(true,false)
        blade.matrixAutoUpdate=false
        blade.matrix.copy(bone.matrixWorld)
        blade.matrixWorldNeedsUpdate=true
      }
      if(!leap&&u.rush>t)place('rush',displayPoint(u),.12,t*5,1.8,Math.min(.8,(u.rush-t)*3))
      if(!leap&&u.fury>t)place('aura',displayPoint(u),.05,-Math.atan2(u.face.y,u.face.x)-Math.PI/2,.86,Math.min(.55,(u.fury-t)*2))
      if(motion&&t>=motion.from){
        const {x,y}=displayPoint(u)
        const dx=motion.start.x-x,dy=motion.start.y-y
        const distance=Math.hypot(dx,dy)
        if(distance>.1){
          const trail=place('charge',displayPoint(u),.2,Math.PI/2-Math.atan2(dy,dx),1,.7)
          trail.scale.y=distance/3.82
        }
      }
    }
    for(const f of game.fx){
      if(!f.dian||!visible(f.p)||!inSight(game,f.p,game.player.team))continue
      const a=(t-f.start)/f.duration,fade=dianFade(a)
      if(a<0||a>=1)continue
      if(f.dian==='swing'){
        if(pools.swings||reduced)continue
        const dx=f.p.x-f.end.x,dy=f.p.y-f.end.y
        place('swing',f.end,1.15,-Math.atan2(dy,dx)+(a-.5)*Math.PI,Math.hypot(dx,dy)+.7,fade)
      }else if(f.dian==='cleave'){
        place('cleave',f.p,.55,a*4,f.r/.18,fade)
        place('burst',f.p,.2,-a*5,f.r,.8*fade)
      }else{
        // Adapt the Spell02 shockwave to the Spell03 landing.
        const leap=f.dian==='leap'
        const r=f.r*dianWave(a)
        if(leap||t-f.start>=stompFracture-stompShock)place('fracture',f.p,.1,0,f.r/1.82,fade)
        place('shock',f.p,.16,a*2,r/1.82,fade)
        place('burst',f.p,.25,-a*4,r,(leap?1:.55)*fade)
        if(leap)place('rush',f.p,.25,a*4,r/.86,fade)
      }
    }
    for(const pool of Object.values(pools))pool.finish()
  }
}
