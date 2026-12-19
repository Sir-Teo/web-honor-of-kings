import {monsterReward} from './hunting.js'
export const golemBuffDuration=70
export const huntRadius=12,roamRadius=9
export function leashRemaining(camp){
  const {spawn,aggro}=camp
  if(!aggro||camp.sideObjective||camp.boss)return Infinity
  if(!aggro.hp)return -Infinity
  return Math.min(huntRadius-Math.hypot(aggro.x-spawn.x,aggro.y-spawn.y),
    roamRadius-Math.hypot(camp.x-spawn.x,camp.y-spawn.y))
}

const golemHP=6000
const openingRoute=['azure','lizard','cheetah','crimson','firebeak']

// Adapted from the camp transforms in APK scene 04309855167474e1.
// The cats and hatchling are shifted off collision boundaries and away from the rocks.
// Species, display name, position, base health, attack, gold, XP.
const camps=[
  [['cheetah','Cheetah',21.9,59.9,2640,90,40,60],['cub','Cheetah Cub',20.3,61.1,1100,60,40,45]],
  [['lizard','Lizard',17.4,45.9,2728,150,54,75],['hatchling','Little Lizard',16.4,43.6,850,52,27,35]],
  [['spiketail','Spiketail Beast',20,32.1,4400,160,51,100]],
  [['boar','Tusked Boar',47,67.7,2112,100,40,55],['piglet','Little Boar',49.1,68.2,670,44,19,25],
    ['piglet','Little Boar',46.2,69.5,670,44,19,25]],
  [['firebeak','Fire Beak',65.1,82,3740,135,58,105]]
]

export function setupJungle(g){
  g.camps=[]
  for(const side of [0,1]){
    const point=(x,y)=>side?{x:100-x,y:100-y}:{x,y}
    for(const [buff,x,y] of [['azure',26,48],['crimson',52,79]]){
      const spawn=point(x,y)
      const camp=g.add(2,'golem',spawn,golemHP,190,3.5)
      Object.assign(camp,{buff,side,spawn,hp:0,deadUntil:30,interval:1.4})
      g.camps.push(camp)
    }
  }
  for(const side of [0,1])for(const group of camps){
    const pack=[]
    for(const [buff,name,x,y,base,attack,gold,xp] of group){
      const spawn=side?{x:100-x,y:100-y}:{x,y}
      const u=g.add(2,'wild',spawn,base,attack,2.5)
      Object.assign(u,{buff,side,spawn,hp:0,deadUntil:30,interval:1.35,
        wild:{name,base,gold,xp,pack,small:pack.length>0}})
      pack.push(u)
      g.camps.push(u)
    }
  }
}

// The boar pack resists physical damage but is vulnerable to spells.
export function awakenCamp(u,t){
  const growth=Math.max(0,Math.floor((t-30)/30))
  const boar=u.buff==='boar'||u.buff==='piglet'
  u.max=u.wild?Math.round(u.wild.base*(1+growth*.08)):golemHP+growth*320
  u.baseDefense=boar?{armor:420,resist:60}:{armor:210,resist:150}
  Object.assign(u,u.spawn,{hp:u.max,aggro:null,returning:false,action:'Idle',defeat:null,monsterStrike:null,attackAt:null})
}

export function claimWild(g,u,v){
  const {gold,xp,name,pack}=v.wild
  const earned=monsterReward(g,u,v,gold,xp)
  v.aggro=null
  v.deadUntil=Infinity
  if(pack.every(m=>!m.hp)){
    for(const m of pack)m.deadUntil=g.time+70
    pack[0].wild.observedClear=v.defeat?.visible
  }
  if(u===g.player){
    g.cue(u,'gold')
    g.notice(name+' · +'+earned+' gold')
  }
}

// Only the last kill starts a pack timer. Seeing one member die must
// not disclose a later clear in fog, even if a scout visits afterwards.
export function campSeconds(g,camp){
  if(camp.hp||camp.wild?.small||!Number.isFinite(camp.deadUntil))return 0
  if(camp.wild){
    if(!camp.wild.observedClear)return 0
  }else if(camp.deadUntil!==30&&!camp.defeat?.visible)return 0
  return Math.max(0,Math.ceil(camp.deadUntil-g.time))
}

export function firstCamp(g,u){
  return g.camps.find(c=>c.side===u.team&&c.buff==='azure')
}

export function jungleTarget(g,u){
  const nearest=(best,c)=>!best||Math.hypot(u.x-c.x,u.y-c.y)<Math.hypot(u.x-best.x,u.y-best.y)?c:best
  const objective=u.hp>u.max*.65&&g.bosses.filter(b=>b.hp).reduce(nearest,null)
  if(objective)return objective
  const available=g.camps.filter(c=>c.side===u.team&&c.hp&&!c.returning)
  const fighting=available.filter(c=>c.aggro===u).reduce(nearest,null)
  if(fighting)return fighting
  if(u.level<4){
    for(const buff of openingRoute){
      const camp=available.find(c=>c.buff===buff)
      if(camp)return camp
    }
  }
  return available.filter(c=>!c.wild).reduce(nearest,null)||available.reduce(nearest,null)
}

// The initial spawn is public. Subsequent countdowns require a witnessed
// clear, just like the minimap. Never distinguish hidden deaths from fog.
export function golemState(g,camp){
  const name=camp.buff==='azure'?'Azure Golem':'Crimson Golem'
  const seconds=campSeconds(g,camp)
  const pit=seconds?{at:camp.deadUntil,seconds,name,life:camp.life}:null
  const seen=!!camp.hp&&!g.concealed(camp,g.player.team)
  return {name,pit,seen}
}
