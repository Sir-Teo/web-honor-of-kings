import {coversStrike} from './strike-shapes.js'
import {markLaunch} from './control.js'
import {controlDuration} from './boots.js'
import {advanceTime} from './match-clock.js'
import {contact} from './impact-audio.js'
import {basicHit} from './weapons.js'
import {clawShape,clawArea,clawStart,clawContact,clawRecovery,slamContact,slamRadius,slamForward,slamRecovery,
  spinStart,spinDuration,spinEnd,spinInterval,spinRadius,spinTicks,mechPulseAt,slowingPulse,empowerDuration,ahead} from './mech-timing.js'
import {restore,shieldTotal} from './kits.js'
import {blockSkill} from './wukong.js'
import {disable} from './rewards.js'
import {exposeAttack} from './vision.js'
import {beginCastMotion} from './cast-motion.js'

export {clawStart,clawContact,slamContact,spinDuration,spinInterval}
export const shieldDuration=3,slamDuration=80/60,spinPulseDuration=13/30

export const repairAmount=u=>280+(u.level-1)*28
export const mechShield=u=>650+130*(u.ranks[0]-1)+.16*(u.bonus?.health||0)
export const mechSpeed=(u,t)=>u.overcharge>t?(.5+.1*(u.ranks[0]-1))*(u.overcharge-t)/shieldDuration:0
export const mechSlow=u=>.15+.075*(u.ranks[2]-1)
export function mechDamage(u,i){
  const rank=u.ranks[i]-1
  return [350+50*rank+1.22*u.atk,400+80*rank+u.atk,380+190*rank+1.1*(u.bonus?.attack||0)][i]
}

// Keep immune heroes out of the aim preview. At impact we need to know
// which protected heroes were actually inside the hitbox.
export function mechTargets(g,u,i,face,center){
  return mechContacts(g,u,i,face,center).filter(e=>!(e.invulnerable>g.time||e.immune>g.time))
}
export function mechContacts(g,u,i,face,center=u){
  const {width,depth,offset}=clawShape
  const point=i===1?ahead(center,face,offset):center
  const radius=i===1?Math.hypot(width,depth)+1e-8:i===2?spinRadius:slamRadius
  return g.enemies(u,radius,point).filter(e=>{
    if(e.returning)return false
    if((e.kind==='tower'||e.kind==='base')&&g.locked(e))return false
    return i!==1||coversStrike(clawArea,center,face,e)
  })
}

function impact(g,u,e,i,cast,slow=false){
  const {damage,roll}=cast
  const structure=e.kind==='tower'||e.kind==='base',t=g.time
  if(!e.hp||e.returning||structure&&g.locked(e))return
  const immune=e.invulnerable>t||e.immune>t
  if(immune||blockSkill(g,e)){
    g.blockedHit(u,e,damage,u.hero.skills[i][0],immune?undefined:'shroud')
    return
  }
  exposeAttack(g,u,e)
  if(!(e.indomitable>t)){
    if(i<2){
      const duration=structure?1.2:controlDuration(e,t)
      disable(g,u,e,t+duration,'stun',cast)
      if(!structure&&!i)markLaunch(e,t,1)
    }else if(slow&&!structure){
      e.mechSlow=advanceTime(t,.5*controlDuration(e,t))
      e.mechRate=mechSlow(u)
    }
  }
  const hp=e.hp,shield=e.shield,barrier=shieldTotal(e,t)
  if(i===0)basicHit(g,u,e,roll,damage,false,false,false,u.hero.skills[i][0])
  else g.hurt(u,e,damage,false,false,false,u.hero.skills[i][0])
  if(i!==0&&(e.hp<hp||shieldTotal(e,t)<barrier))contact(g,e,'114-impact')
  if(structure&&(e.hp<hp||e.shield<shield))restore(g,u,repairAmount(u))
}

export function castMech(g,u,i,v){
  const start=g.time
  if(!i){
    u.shield=mechShield(u)
    u.shieldUntil=u.overcharge=start+shieldDuration
    u.slam=start+empowerDuration
    u.busy=start
  }else if(i===1){
    u.busy=start+clawRecovery
    u.claw={start,face:v,damage:mechDamage(u,1)}
  }else{
    u.busy=start+spinStart
    u.mechSpin={start,face:v,count:0,damage:mechDamage(u,2)}
  }
}

export function slamMech(g,u){
  u.slam=0
  u.mechJump={roll:u.weaponRoll,start:g.time,...ahead(u,u.face,slamForward),damage:mechDamage(u,0)}
  u.action='Spell1_atk'
  u.busy=g.time+slamRecovery
  beginCastMotion(u,0,g.time,u.face)
}

export function advanceMech(g,u){
  const {claw,mechJump:jump,mechSpin:spin}=u
  const t=g.time+1e-8
  if(claw&&t>=claw.start+clawContact){
    u.claw=null
    const v=claw.face
    const fx=g.effect('sector',u,v,'#76ecff',24/30-(clawContact-clawStart),clawShape.reach)
    fx.shape=clawShape
    fx.mech=true
    for(const e of mechContacts(g,u,1,v))impact(g,u,e,1,claw)
  }
  if(jump&&t>=jump.start+slamContact){
    u.mechJump=null
    g.effect('hammer',jump,jump,'#ffdc8b',slamDuration,slamRadius).mech=true
    for(const e of mechContacts(g,u,0,null,jump))impact(g,u,e,0,jump)
  }
  while(spin&&spin.count<spinTicks&&t>=mechPulseAt(spin,spin.count)){
    const slow=slowingPulse(spin.count)
    spin.count++
    g.effect('ring',u,u,'#8ffaff',spinPulseDuration,spinRadius).mech=true
    for(const e of mechContacts(g,u,2))impact(g,u,e,2,spin,slow)
  }
  if(spin&&t>=spin.start+spinEnd)u.mechSpin=null
}
