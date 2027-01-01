import {sparkAction} from './assets/spark-action.js'
import {scarAction} from './assets/frostscar.js'
import {advanceTime} from './match-clock.js'
import {chainTarget} from './chain-target.js'
import {sunpoolActive,sunpoolPower,sunpoolTarget} from './daybreak.js'
import {veilBeforeHit} from './defense-items.js'
import {crimsonHit} from './crimson.js'
import {apoplexy} from './defensive-actives.js'
import {restore,shieldTotal} from './kits.js'
import {itemHeal,tickItemHeal} from './item-healing.js'
import {basicSound,contact} from './impact-audio.js'
import {strikeContact} from './contact.js'
import {controlDuration} from './boots.js'
import {innateCrit} from './attack-limits.js'

export const weapons=[
  [1125,'Demonsbane',2060,{attack:90,resist:150,health:600},[1122,1313,1111]],
  [1126,'Doomsday',2100,{attack:40,speed:20,drain:20,health:500},[1122,1112,1114]],
  [1127,'Destiny',2060,{attack:75,speed:15,health:500},[1121,1112,1311]],
  [1133,'Eternity Blade',2110,{attack:120,crit:20},[1121,1116]],
  [1134,'Master Sword',2100,{attack:55,speed:15,crit:20,health:600},[1116,1122,1112]],
  [1135,'Sparkforged Dagger',2040,{attack:40,speed:35,swift:7.5},[1123,1111,1112]],
  [1137,'Axe of Torment',2090,{attack:80,cdr:10,health:500},[1124,1122]],
  [1138,"Overlord's Might",2540,{attack:150,cdr:5},[1121,1121,1218]],
  [1155,"Daybreaker's Virtue",2570,{attack:75,speed:30,crit:15},[1121,1123,1113]],
  [11210,'Mortal Punisher',2080,{attack:100,speed:20,drain:20},[1121,1114,1112]]
]
const maimNote='Maim · The first hero hit by a skill slows by 10–20% and deals 20% less damage to you for 3s. Cooldown 8s. '
const precisionNote='Precision · Basic hits deal 25 extra damage, doubled for ranged heroes. '
export const weaponEffects={
  1161:'Enter stealth for 2.5s (1.25s melee), gain 30% movement speed and heal 130–260 plus 6% of HP lost in the preceding 3s every second. Attacking or casting breaks stealth after 0.5s. Cooldown 75s.',
  11311:'Reduce damage taken by 30% for 3s. Cooldown 75s.',
  1157:'Cleanse control, reduce damage by 35%, gain 30% movement speed and cross terrain for 3s. Hero kills refresh the duration. Cooldown 75s.',
  1141:'Gain 20% movement speed and 125 ranged attack reach for 5s. Cooldown 75s.',
  1156:'Gain 40% movement speed for 5s. Ranged attacks gain 125 reach and hit a second enemy for 30% damage. Cooldown 75s.'
}
export const weaponNotes={
  1136:'Storm Strike grants 20% attack speed and 5% movement speed for 3.5s on a critical hit.',
  1132:'Recuperation · Gain 25% physical skill lifesteal. This passive does not stack.',
  1128:'Deepfrost · Hits slow by 5–10% for 1.5s, stacking twice. Frostbite deals 135–270 plus 45% extra physical attack every 3s.',
  1159:'Tempest · Basic attack and skill hits grant 2% attack speed, movement speed and damage for 2.5s. Stacks five times.',
  1161:'Traceless · '+weaponEffects[1161],
  11311:maimNote+'Dispel · '+weaponEffects[11311],
  1157:maimNote+'Dispel · '+weaponEffects[1157],
  1141:precisionNote+'Daybreak · '+weaponEffects[1141],
  1156:precisionNote+'Daybreak · '+weaponEffects[1156],
  1125:'Anti-Mage · Gain magic defense equal to half your physical attack, up to 250.',
  1126:'Destruction · Basic attacks add 80–160 physical damage plus 7% of the target’s extra HP.',
  1127:'Dark Curtain · Survive lethal damage at 1 HP. Gain immunity and 15% movement and attack speed for 1s (0.75s ranged), plus 0.01s per 5s equipped, up to 0.5s extra. Cooldown 120s.',
  1133:'Relentless · Gain 20% critical damage plus 1% per 2% critical rate, up to 50% total.',
  1134:'Savagery · Casting grants 12% movement speed for 2s. Your next basic hit within 5s deals 80% attack as extra physical damage. Cooldown 3s.',
  1135:`Spark · Basic attacks add 40–80 magic damage. Every third hit deals 160–400 more and chains to up to 3 other enemies, jumping to the nearest within ${sparkAction.radius/10} range each time.`,
  1137:'Sever · Gain 90–180 physical pierce as you level.',
  1138:'Siege Breaker · Deal 30% extra damage to targets below half health.',
  1155:'Sunder · Gain 15% physical pierce and 25 basic attack damage. Both bonuses double for ranged heroes.',
  11210:'Imperil · Hits cut healing by 35% for 2.5s. Below 30% HP, recover 375–750 HP over 5s. Cooldown 20s.'
}
const progress=u=>(u.level-1)/14
const ranged=u=>u.hero.ranged
export function equipWeapons(u,ids,total,base){
  const gear=new Set(ids.filter(id=>weaponNotes[id]))
  u.weapons=gear.size?gear:null
  if(gear.has(1125))total.resist=(total.resist||0)+Math.min(250,Math.floor((base.atk+(total.attack||0))/2))
  if(gear.has(1137))total.physicalPierce=(total.physicalPierce||0)+Math.round(90+90*progress(u))
  if(gear.has(1155))total.pierce=Math.max(total.pierce||0,ranged(u)?30:15)
  if(gear.has(1133)){
    const rate=total.crit+innateCrit(u.hero.id)
    total.critDamage=(total.critDamage||0)+Math.min(50,20+Math.floor(rate/2))
  }
  if(!gear.has(1127))u.curtainAge=0
  if(!gear.has(11210))u.punisherHeal=null
  if(!gear.has(1159))u.tempestUntil=0
  if(!gear.has(1161))u.recentLoss=null
  if(!gear.has(1134))u.masterSpeedUntil=0
  if(u.master&&!(u.master.arcane?u.magicItems?.has(1236):u.master.scar?ids.includes(13310):gear.has(1134)))u.master=null
  if(!gear.has(1135))u.sparks=0
}

export const curtainCooldown=120
export const curtainReady=(u,t)=>u.weapons?.has(1127)&&!(u.curtainReady>t)
export function darkCurtain(u,t){
  const bonus=Math.min(.5,Math.floor((u.curtainAge||0)/5)*.01)
  u.hp=Math.max(1,u.hp)
  u.curtainReady=advanceTime(t,curtainCooldown)
  u.curtainAt=t
  u.curtainUntil=u.invulnerable=advanceTime(t,(ranged(u)?.75:1)+bonus)
}
export const curtainSpeed=(u,t)=>u.curtainUntil>t?.15:0
export const masterSpeed=(u,t)=>u.masterSpeedUntil>t?.12:0
export function armSword(u,t){
  const arcane=!!u.magicItems?.has(1236)
  const scar=!arcane&&!!u.defenseItems?.has(13310)
  if((!arcane&&!scar&&!u.weapons?.has(1134))||u.masterReady>t)return
  u.master={start:t,until:advanceTime(t,5),arcane,scar}
  if(u.weapons?.has(1134))u.masterSpeedUntil=advanceTime(t,2)
  u.masterReady=advanceTime(t,arcane?2.5:scar?1.2:3)
}
export function punisher(u,t){
  if(!u.weapons?.has(11210)||u.punisherReady>t||u.hp>=u.max*.3)return
  u.punisherReady=advanceTime(t,20)
  u.punisherHeal=itemHeal(t,5,375+375*progress(u))
}
export function weaponTick(g,u,dt){
  if(u.weapons.has(1127))u.curtainAge=Math.min(250,advanceTime(u.curtainAge||0,dt))
  if(u.punisherHeal)u.punisherHeal=tickItemHeal(g,u,u.punisherHeal,dt)
}

// One shared record per swing, including split arrows and delayed area hits.
// A projectile already in flight cannot consume a later cast's charge.
export const hasWeaponEffects=u=>u.weapons||u.defenseItems?.has(13310)||u.defenseItems?.has(1328)||u.defenseItems?.has(1350)||u.magicItems?.has(1236)||u.magicItems?.has(1728)
export const bladeSpeed=(u,t)=>u.excaliburUntil>t?.1*u.excaliburStacks:0

export function weaponRoll(u,t){
  if(!hasWeaponEffects(u)&&u.boots!==1425&&!sunpoolActive(u,t))return
  return {life:u.life,master:u.master?.until>t?u.master:null}
}
export function weaponDamage(u,v,t,master=u.master){
  const gear=u.weapons
  let physical=apoplexy(u),sorcery=0,excalibur=0
  if(gear?.has(1155)||gear?.has(1141)||gear?.has(1156))physical+=ranged(u)?50:25
  if(gear?.has(1126))physical+=80+80*progress(u)+.07*(v.bonus?.health||0)
  let scar=0
  if(master===u.master&&master?.until>t){
    if(master.arcane)sorcery=180+180*progress(u)+.4*u.magic
    else if(master.scar)scar=210+210*progress(u)
    else if(gear?.has(1134))physical+=.8*u.atk
  }
  if(u.magicItems?.has(1728)){
    physical+=60
    if(bladeSpeed(u,t)>=.2&&!(u.excaliburReady>t))excalibur=.3*u.magic
  }
  const chain=gear?.has(1135)&&u.sparks===2?160+240*progress(u):0
  const spark=gear?.has(1135)?40+40*progress(u)+chain:0
  return {physical:physical+scar,scar,magic:sorcery+excalibur+spark,sorcery,excalibur,spark,chain}
}

export const lightningRecovery=u=>u.boots===1425?(ranged(u)?30:20)*(1+progress(u)):0

export const frostscarRadius=scarAction.radius/1000

// The item action spawns on the victim. Each following lock starts from
// the last impact, never from the attacker or a future target's position.
export function sparkHop(g,u,from,seen,at,forecast){
  if(seen.size>=4)return
  const v=chainTarget(g,u,from,seen,sparkAction.radius/1000,at,forecast)
  if(!v)return
  const {x,y}=forecast?.point?.(from,at)??from
  return {x,y,v,life:v.life,flyAt:at,speed:sparkAction.speed/1000}
}

export const sparkDeadline=at=>advanceTime(at,sparkAction.lifetime/1000)

export function landSpark(g,{u,v,damage,boltX,boltY,visited,expires}){
  const height=sparkAction.height/1000
  const arc=g.effect('bolt',{x:boltX,y:boltY},v,'#9ffaff',sparkAction.arc/1000)
  arc.spark=true
  arc.height=arc.endHeight=height
  visited.add(v)
  if(v.hp)g.hurt(u,v,damage,true,false,true,'Chain lightning')
  if(u.retired||g.time>=expires)return
  const hop=sparkHop(g,u,v,visited,g.time)
  if(!hop)return
  g.shots.push({...hop,u,damage,spark:true,secondary:true,expires,visited,
    handX:0,handY:0,hitRadius:0,boltX:hop.x,boltY:hop.y,boltHeight:height,height})
}

export function weaponHit(g,u,v,roll){
  if(!roll||roll.used||roll.life!==u.life||!u.hp||v.kind==='tower'||v.kind==='base')return
  roll.used=true
  if(u.boots===1425)restore(g,u,lightningRecovery(u),null,false)
  const t=g.time
  const {physical,scar,sorcery,excalibur,spark,chain}=weaponDamage(u,v,t,roll.master)
  if(u.magicItems?.has(1728)){
    if(excalibur)u.excaliburReady=advanceTime(t,.2)
    u.excaliburStacks=u.excaliburUntil>t?2:1
    u.excaliburUntil=advanceTime(t,5)
  }
  if(roll.master&&roll.master===u.master)u.master=null
  if(scar){
    const radius=frostscarRadius
    // Only the opening scan hits. The hostile mark stays at that point.
    const field=g.effect('frost',v,v,'#96cdff',scarAction.field/1000,radius)
    field.frostItem='scar'
    field.team=u.team
    for(const e of g.enemies(u,radius,v)){
      if(e.kind==='tower'||e.kind==='base'||e.invulnerable>t)continue
      if(!(e.indomitable>t||e.boss||g.damageBlocked(e,false))){
        e.scarSlow=advanceTime(t,.5*controlDuration(e,t))
        e.scarRate=.15*(1+progress(u))*(ranged(u)?.5:1)
      }
      g.hurt(u,e,scar,false,false,true,'Frostscar')
    }
  }
  if(physical>scar&&v.hp)g.hurt(u,v,physical-scar,false,false,true,'Weapon damage')
  if(sorcery&&v.hp)g.hurt(u,v,sorcery,true,false,true,'Savagery')
  if(excalibur&&v.hp)g.hurt(u,v,excalibur,true,false,true,'Excalibur')
  const second=sunpoolTarget(g,u,v)
  if(second){
    g.effect('bolt',u,second,'#ffda83',.2)
    g.hurt(u,second,sunpoolPower(u),false,false,true,'Daybreak')
  }
  if(!spark)return
  u.sparks=((u.sparks||0)+1)%3
  if(v.hp)g.hurt(u,v,spark-chain,true,false,true,'Spark')
  if(!chain)return
  landSpark(g,{u,v,damage:chain,boltX:u.x,boltY:u.y,visited:new Set(),expires:sparkDeadline(t)})
}

// Ordinary physical lifesteal (including Frenzy) is an attack stat.
// Recuperation applies once per physical skill hit, regardless of copies.
export const attackDrain=(u,t)=>(u.drain||0)+(u.rageUntil>t?.2:0)
export const magicDrain=(u,t)=>(u.vamp||0)+(u.rageUntil>t?.3:0)
export const skillDrain=u=>u.weapons?.has(1132)?.25:0

// Both paths call this only on HP or shield contact. The equipment
// roll is optional, so a bare hero also applies the golem buff.
export function basicContact(g,u,v,roll){
  if(roll)weaponHit(g,u,v,roll)
  crimsonHit(u,v,g.time)
}

// Special basic attacks bypass the normal shot queue.
export function basicHit(g,u,v,roll,damage,magic,pure,secondary,cause,critical){
  const hp=v.hp,shield=shieldTotal(v,g.time),veil=magic&&veilBeforeHit(v,g.time)
  // An enhanced attack can have its own label in the death recap.
  const dealt=g.hurt(u,v,damage,magic,pure,secondary,cause,critical,undefined,true)
  if(hp>v.hp||shield>shieldTotal(v,g.time)||magic&&veil>v.veil){
    if(u.hero)contact(g,v,basicSound(u.hero.id))
    if(u.hero?.id===110)strikeContact(g,v,u.hero.id)
    basicContact(g,u,v,roll)
  }
  return dealt
}
