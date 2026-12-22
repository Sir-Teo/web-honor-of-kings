import {spinStart} from './mech-timing.js'
import * as T from './lib/three.module.min.js'
import {loadImpact} from './mech-impact.js'
import {inSight} from './vision.js'
import {loadPulse,loadRotor} from './mech-spin.js'
import {loadMechSkills} from './mech-skills.js'
import {clawContact,shieldDuration} from './liu-shan.js'

export async function mechPools(scene,quality){
  const loader=new T.TextureLoader()
  const base=fetch('assets/liu-shan.json').then(r=>r.json())
  const [rotor,pulse,skills,ground]=await Promise.all([
    base.then(d=>loadRotor(scene,d.rotor,quality,loader)),
    base.then(d=>loadPulse(scene,d.rotor.pulse,quality,loader)),
    base.then(d=>loadMechSkills(scene,d,quality,loader)),
    base.then(d=>loadImpact(scene,d.ground,quality,loader))
  ])
  return {rotor,pulse,skills,ground}
}

export async function mechEffects(scene,game,camera){
  const pools=await mechPools(scene,game.settings.quality)
  return (hidden,visible,displayPoint=u=>u,now=game.time,reduced=false,models)=>{
    const t=game.time
    for(const u of game.heroes){
      if(u.hero.id!==114||hidden.has(u)||!visible(u))continue
      if(u.overcharge>t&&u.shield>0){
        const head=u.mechJump&&models?.get(u)?.mechHead
        pools.skills.charge(now-u.overcharge+shieldDuration,displayPoint(u),camera,reduced,head)
      }
      if(u.claw)pools.skills.smash(now-u.claw.start,displayPoint(u),u.claw.face,reduced)
      if(u.mechJump)pools.skills.warning(now-u.mechJump.start,u.mechJump,reduced)
      if(u.mechSpin){
        const {start,face}=u.mechSpin
        pools.rotor.draw(now-start-spinStart,displayPoint(u),Math.atan2(face.x,face.y),reduced)
      }
    }
    for(const f of game.fx){
      if(!f.mech||!visible(f.p)||!inSight(game,f.p,game.player.team))continue
      const a=(t-f.start)/f.duration
      if(a<0||a>=1)continue
      if(f.kind==='hammer')pools.ground.draw(now-f.start,f.p,reduced)
      if(f.kind==='ring')pools.pulse.draw(now-f.start,f.p,camera,reduced)
      if(f.kind==='sector')pools.skills.smash(now-f.start+clawContact,f.p,f.end,reduced)
    }
    for(const pool of Object.values(pools))pool.finish()
  }
}
