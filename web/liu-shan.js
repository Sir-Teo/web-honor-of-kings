import {clawShape} from './aim.js'
import {restore,dist} from './kits.js'
import {blockSkill} from './wukong.js'
import {disable} from './rewards.js'

export const mechClips=['Spell1_idle','Spell1_run','Spell1_atk']
export const repairAmount=u=>280+(u.level-1)*28
export const mechShield=u=>650+130*(u.ranks[0]-1)+.16*(u.bonus?.health||0)
export const mechSpeed=(u,t)=>u.overcharge>t?(.5+.1*(u.ranks[0]-1))*(u.overcharge-t)/3:0
export const mechSlow=u=>.15+.075*(u.ranks[2]-1)
export function mechDamage(u,i){
  const rank=u.ranks[i]-1
  return [350+50*rank+1.22*u.atk,400+80*rank+u.atk,380+190*rank+1.1*(u.bonus?.attack||0)][i]
}

function impact(g,u,e,i,damage,slow=false){
  const structure=e.kind==='tower'||e.kind==='base',t=g.time
  if(!e.hp||e.returning||e.invulnerable>t||e.immune>t||structure&&g.locked(e)||blockSkill(g,e))return
  if(!(e.indomitable>t)){
    if(i<2){
      const duration=structure?1.2:e.rageUntil>t?.85:1
      disable(g,u,e,t+duration)
      if(!structure&&!i){
        e.launchedUntil=t+duration
        e.launchDuration=duration
      }
    }else if(slow&&!structure){
      e.mechSlow=t+.5
      e.mechRate=mechSlow(u)
    }
  }
  const hp=e.hp,shield=e.shield
  g.hurt(u,e,damage,false,false,false,u.hero.skills[i][0])
  if(structure&&(e.hp<hp||e.shield<shield)){
    const healed=restore(g,u,repairAmount(u))
    if(healed>0)g.effect('number',u,u,'#87ffad',.65,1,'+'+Math.round(healed))
  }
}

export function castMech(g,u,i,v){
  const start=g.time
  if(!i){
    u.shield=mechShield(u)
    u.shieldUntil=u.overcharge=start+3
    u.slam=start+4
  }else if(i===1){
    u.claw={start,face:v,damage:mechDamage(u,1)}
  }else{
    u.mechSpin={start,face:v,count:0,damage:mechDamage(u,2)}
  }
}

export function slamMech(g,u,target){
  u.slam=0
  u.mechJump={start:g.time,x:target.x,y:target.y,damage:mechDamage(u,0)}
  u.action='Spell1_atk'
  u.busy=g.time+.9
}

export function advanceMech(g,u){
  const {claw,mechJump:jump,mechSpin:spin}=u
  const t=g.time+1e-8
  // Contact frames from the left and right hand tracks at 30 fps.
  if(claw&&t>=claw.start+14/30){
    u.claw=null
    const v=claw.face
    g.effect('sector',u,v,'#76ecff',.24,clawShape.reach).shape=clawShape
    for(const e of g.enemies(u,clawShape.reach)){
      if((e.x-u.x)*v.x+(e.y-u.y)*v.y>=clawShape.cosine*dist(u,e))impact(g,u,e,1,claw.damage)
    }
  }
  if(jump&&t>=jump.start+20/30){
    u.mechJump=null
    g.effect('hammer',jump,jump,'#ffdc8b',.42,3)
    for(const e of g.enemies(u,3,jump))impact(g,u,e,0,jump.damage)
  }
  while(spin&&spin.count<6&&t>=spin.start+.5*(spin.count+1)){
    spin.count++
    const slow=spin.count%2===0
    g.effect('ring',u,u,'#8ffaff',.28,5)
    for(const e of g.enemies(u,5))impact(g,u,e,2,spin.damage,slow)
    if(spin.count===6)u.mechSpin=null
  }
}
