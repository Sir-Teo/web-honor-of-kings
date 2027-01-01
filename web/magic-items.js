import {queueItemHit,frostbiteSlow} from './item-effects.js'
import {advanceTime,tickRate} from './match-clock.js'
import {scheduleField} from './pulse-fields.js'
import {echoAction} from './assets/reverberation.js'
import {restore,applyImperil} from './kits.js'
import {maxLevel} from './skill-order.js'

export const magicItems=[
  [1233,'Scepter of Reverberation',2100,{magic:210,swift:7.5},[1224,1221]],
  [1234,'Frozen Breath',2100,{magic:180,cdr:7.5,health:500},[1214,1221,1311]],
  [1235,'Mask of Agony',2080,{magic:100,cdr:7.5,health:900},[1214,1325]],
  [12211,'Venomous Staff',2040,{magic:230,cdr:7.5,swift:7.5},[1214,1224]],
  [1237,"Augur's Word",2150,{magic:140,mana:450,health:900},[1221,1325,1212]],
  [1238,"Sage's Tome",2610,{magic:350,cdr:10},[1221,1221,1214]],
  [1240,'Insatiable Tome',2060,{magic:160,vamp:24,health:750},[1222,1221,1311]],
  [1244,'Breakthrough Robe',2120,{magic:130,health:900},[1221,1325]],
  [1727,'Twilight Stream',2040,{magic:160,cdr:10,health:500},[1214,1221,1311]]
]
export const magicEffects={
  1728:'Gain 10% attack speed per hit for 5s, up to twice. At two stacks add 30% magic attack as magic damage every 0.2s.'
}
export const magicNotes={
  1227:'Mana Shield · Below 30% HP, break control and gain a shield worth 500–1,000 plus magic attack and 7.5% bonus HP. Gain 30% movement speed for 4s. Cooldown 90s.',
  1236:'Savagery · After a skill, your next basic hit within 5s deals 180–360 plus 40% magic attack as magic damage. Shares Savagery with Master Sword. Cooldown 2.5s.',
  1728:'Precision · Basic hits deal 60 extra physical damage. Excalibur · '+magicEffects[1728],
  1239:'Moonguard · Become immune for 1.5s. You cannot move, attack or cast during this time. Cooldown 75s.',
  1242:'Moonguard · Become immune and unable to act for 1.5s. Then gain 60% fading movement speed and recover 1,000 HP plus magic attack over 2s. Cooldown 75s.',
  1226:'Mana Spring · Restore 1.5% mana and 0.5% HP per second. At full mana, restore 1% HP instead.',
  1233:'Echo · A skill hit creates a burst for 0.5s. Enemies within 400 take 140–280 magic damage plus 28% magic attack once. Cooldown 5s.',
  1234:'Deep Freeze · Hits slow by 5–10% for 1.5s, stacking twice. Frostbite adds 75–150 magic damage plus 15% magic attack every 3s.',
  1235:'Torment · Skill hits burn 3% of current HP four times over 3s. Each tick caps at 200 against monsters. Cooldown 3s per target.',
  12211:'Imperil · Attacks and skills reduce healing and lifesteal by 35% for 2.5s.',
  1237:'Augury · Add 50–100 plus 10% magic attack to both defenses. Restore 20% HP and mana over 3s on level up, then every 45s at max level.',
  1238:'Enlightenment · Each 100 magic attack grants 0.5% more damage and 0.5% damage reduction.',
  1240:'Arcane Conversion · Gain 1% cooldown reduction per 2% magic lifesteal.',
  1244:'Breakthrough · Bonus HP grants extra magic attack (20–100) and flat magic pierce (30–150).',
  1727:'Purge · Damage to heroes grants 20–40 flat magic pierce for 4s. Stacks six times.'
}

const scale=u=>1+(u.level-1)/(maxLevel-1)
export function equipMagic(u,ids,total){
  const gear=new Set(ids.filter(id=>magicNotes[id]))
  u.magicItems=gear.size?gear:null
  if(!gear.has(1728))u.excaliburUntil=0
  if(!gear.has(1227))u.manaShieldUntil=u.manaShield=0
  if(!gear.has(1727))u.purgeUntil=0
  if(!gear.has(1237))u.rewardLeft=u.rewardAt=0
  if(gear.has(1244)){
    total.magic+=Math.min(100,20*scale(u)+.02*total.health)
    total.magicPierce=(total.magicPierce||0)+Math.min(150,30*scale(u)+.03*total.health)
  }
  if(gear.has(1240))total.cdr=(total.cdr||0)+Math.floor(total.vamp/2)
  const power=(total.magic||0)*(1+(total.amplify||0)/100)
  if(gear.has(1237)){
    const extra=Math.round(50*scale(u)+.1*power)
    for(const key of ['armor','resist'])total[key]=(total[key]||0)+extra
  }
  u.enlightenment=gear.has(1238)?Math.floor(power/100)*.005:0
}
export const manaShieldCooldown=90
export const manaShieldReady=(u,t)=>u.magicItems?.has(1227)&&!(u.manaShieldReady>t)
export function manaShield(u,t){
  if(!manaShieldReady(u,t)||!u.hp||u.hp>=.3*u.max)return false
  u.manaShieldReady=advanceTime(t,manaShieldCooldown)
  u.manaShieldUntil=advanceTime(t,4)
  u.manaShield=500*scale(u)+u.magic+.075*(u.bonus.health||0)
  return true
}

export function augurTick(g,u,dt,leveled=false){
  if(!u.magicItems?.has(1237))return
  if(u.level===maxLevel&&!u.rewardAt)u.rewardAt=g.time+45
  if(leveled||u.rewardAt&&g.time>=u.rewardAt){
    u.rewardLeft=3
    if(u.level===maxLevel)u.rewardAt=g.time+45
  }
  if(u.rewardLeft>0&&u.hp){
    const step=Math.min(dt,u.rewardLeft)
    u.rewardLeft-=step
    restore(g,u,u.max*step/15,null,false)
    u.mana=Math.min(u.maxMana,u.mana+u.maxMana*step/15)
  }
}

export const purgePierce=(u,t)=>u.purgeUntil>t?u.purgeStacks*20*scale(u):0

// The physical Frostbite item takes priority over Frozen Breath.
export const frozenBreathDamage=(u,t)=>u.magicItems?.has(1234)&&!u.weapons?.has(1128)&&
  !(u.frostbiteReady>t)?75*scale(u)+.15*u.magic:0

export const echoDamage=(u,t)=>u.magicItems?.has(1233)&&!(u.echoReady>t)?140*scale(u)+.28*u.magic:0

export function magicHit(g,u,v,cause){
  const gear=u.magicItems,t=g.time
  if(gear.has(1727)&&v.hero){
    u.purgeStacks=u.purgeUntil>t?Math.min(6,u.purgeStacks+1):1
    u.purgeUntil=advanceTime(t,4)
  }
  const skill=u.hero.skills.some(([name])=>name===cause)
  if(!skill&&cause!=='Basic attack')return
  if(gear.has(12211)&&v.hero)applyImperil(v,t,12211)
  // Resolve bonus damage after the triggering hit finishes death and reward handling.
  const life=v.life
  const hit=(target,amount,name)=>g.hurt(u,target,amount,true,false,true,name)
  if(gear.has(1234)&&!u.weapons?.has(1128)&&v.hp){
    frostbiteSlow(u,v,t)
    const amount=frozenBreathDamage(u,t)
    if(amount){
      u.frostbiteReady=advanceTime(t,3)
      queueItemHit(g,u,v,amount,true,'Frostbite')
    }
  }
  if(!skill)return
  const echo=echoDamage(u,t)
  if(echo){
    u.echoReady=advanceTime(t,5)
    const point={x:v.x,y:v.y}
    const radius=echoAction.radius/1000
    // The contact is on the burst object. Keep the triggering point
    // even when the first victim moves or dies. The track has no scan
    // interval, so check each simulation step during its active window.
    scheduleField(g,u,point,{kind:'reverberation',item:'Echo',detached:true,radius,power:echo,
      first:0,scan:1/tickRate,interval:echoAction.active/1000,count:1,limit:1},
      e=>hit(e,echo,'Echo'))
    g.effect('reverberation',point,point,'#94caff',echoAction.duration/1000,radius).team=u.team
  }
  if(gear.has(1235)&&v.hp){
    u.torment??=new WeakMap()
    const prev=u.torment.get(v)
    if(prev?.life===life&&prev?.until>t)return
    u.torment.set(v,{life,until:advanceTime(t,3)})
    for(let i=0;i<4;i++)g.later(u,i,()=>{
      if(v.hp&&v.life===life)hit(v,Math.min(v.buff?200:Infinity,v.hp*.03),'Torment')
    })
  }
}
