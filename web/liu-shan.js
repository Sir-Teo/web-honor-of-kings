import {markLaunch} from './control.js'
import {controlDuration} from './boots.js'
import {basicHit} from './weapons.js'
import {clawShape} from './aim.js'
import {restore,dist} from './kits.js'
import {blockSkill} from './wukong.js'
import {disable} from './rewards.js'
import {exposeAttack} from './vision.js'
import {beginCastMotion} from './cast-motion.js'

const spinTicks=6
// The hands reverse on frame 10 and meet on frame 14. The last trail
// remains visible for another 20 frames after the cone hits.
export const clawStart=10/30,clawContact=14/30,shieldDuration=3
export const slamContact=20/30,slamDuration=80/60
export const spinInterval=.5,spinPulseDuration=13/30
export const spinDuration=spinTicks*spinInterval

export const repairAmount=u=>280+(u.level-1)*28
export const mechShield=u=>650+130*(u.ranks[0]-1)+.16*(u.bonus?.health||0)
export const mechSpeed=(u,t)=>u.overcharge>t?(.5+.1*(u.ranks[0]-1))*(u.overcharge-t)/shieldDuration:0
export const mechSlow=u=>.15+.075*(u.ranks[2]-1)
export function mechDamage(u,i){
  const rank=u.ranks[i]-1
  return [350+50*rank+1.22*u.atk,400+80*rank+u.atk,380+190*rank+1.1*(u.bonus?.attack||0)][i]
}

// Aiming can inspect this list without consuming a spell shield.
export function mechTargets(g,u,i,face,center=u){
  const radius=[3,clawShape.reach,5][i]
  return g.enemies(u,radius,center).filter(e=>{
    if(e.returning||e.invulnerable>g.time||e.immune>g.time)return false
    if((e.kind==='tower'||e.kind==='base')&&g.locked(e))return false
    return i!==1||(e.x-center.x)*face.x+(e.y-center.y)*face.y>=clawShape.cosine*dist(center,e)
  })
}

function impact(g,u,e,i,cast,slow=false){
  const {damage,roll}=cast
  const structure=e.kind==='tower'||e.kind==='base',t=g.time
  if(!e.hp||e.returning||e.invulnerable>t||e.immune>t||structure&&g.locked(e)||blockSkill(g,e))return
  exposeAttack(g,u,e)
  if(!(e.indomitable>t)){
    if(i<2){
      const duration=structure?1.2:controlDuration(e,t)
      disable(g,u,e,t+duration,'stun',cast)
      if(!structure&&!i)markLaunch(e,t,1)
    }else if(slow&&!structure){
      e.mechSlow=t+.5
      e.mechRate=mechSlow(u)
    }
  }
  const hp=e.hp,shield=e.shield
  if(i===0)basicHit(g,u,e,roll,damage,false,false,false,u.hero.skills[i][0])
  else g.hurt(u,e,damage,false,false,false,u.hero.skills[i][0])
  if(structure&&(e.hp<hp||e.shield<shield)){
    restore(g,u,repairAmount(u))
  }
}

export function castMech(g,u,i,v){
  const start=g.time
  if(!i){
    u.shield=mechShield(u)
    u.shieldUntil=u.overcharge=start+shieldDuration
    u.slam=start+4
  }else if(i===1){
    u.claw={start,face:v,damage:mechDamage(u,1)}
  }else{
    u.mechSpin={start,face:v,count:0,damage:mechDamage(u,2)}
  }
}

export function slamMech(g,u,target){
  u.slam=0
  u.mechJump={roll:u.weaponRoll,start:g.time,x:target.x,y:target.y,damage:mechDamage(u,0)}
  u.action='Spell1_atk'
  u.busy=g.time+.9
  beginCastMotion(u,0,g.time,u.face)
}

export function advanceMech(g,u){
  const {claw,mechJump:jump,mechSpin:spin}=u
  const t=g.time+1e-8
  // Contact frames from the left and right hand tracks at 30 fps.
  if(claw&&t>=claw.start+clawContact){
    u.claw=null
    const v=claw.face
    const fx=g.effect('sector',u,v,'#76ecff',20/30,clawShape.reach)
    fx.shape=clawShape
    fx.mech=true
    for(const e of mechTargets(g,u,1,v))impact(g,u,e,1,claw)
  }
  if(jump&&t+1e-8>=jump.start+slamContact){
    u.mechJump=null
    g.effect('hammer',jump,jump,'#ffdc8b',slamDuration,3).mech=true
    for(const e of mechTargets(g,u,0,null,jump))impact(g,u,e,0,jump)
  }
  while(spin&&spin.count<spinTicks&&t>=spin.start+spinInterval*(spin.count+1)){
    spin.count++
    const slow=spin.count%2===0
    g.effect('ring',u,u,'#8ffaff',spinPulseDuration,5).mech=true
    for(const e of mechTargets(g,u,2))impact(g,u,e,2,spin,slow)
    if(spin.count===spinTicks)u.mechSpin=null
  }
}
