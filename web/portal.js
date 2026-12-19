import {monsterReward} from './hunting.js'
import {endRecall} from './wukong.js'
import {dist} from './kits.js'
import {open} from './nav.js'

export function setupPortal(g){
  function objective(buff,name,x,y,base,first){
    const spawn={x,y},unit=g.add(2,'neutral',spawn,base,0,0)
    return Object.assign(unit,{buff,spawn,hp:0,deadUntil:first,sideObjective:true,
      wild:{base,name,pack:[unit]},speed:4.8})
  }
  g.falcon=objective('falcon','Fire Falcon',76,79,2100,30)
  g.sprite=objective('sprite','Teleportation Sprite',12,12,1900,60)
  g.portal={open:false,ready:0,owner:null,channel:null}
}

export function claimSide(g,u,v){
  v.aggro=null
  g.objectives.push({time:g.time,team:u.team,name:v.wild.name,by:u.hero.name})
  if(v===g.falcon){
    v.deadUntil=Infinity
    monsterReward(g,u,v,55,90)
    for(const h of g.heroes)if(h.team===u.team)h.gold+=20
    g.notice((u.team?'Red':'Blue')+' claimed Fire Falcon · +100 team gold')
  }else{
    v.deadUntil=g.time+60
    monsterReward(g,u,v,63,100)
    g.portal.open=g.time<600
    g.notice('Clash Lane portal open')
  }
  if(u===g.player)g.cue(u,'gold')
}

// Keep the bird in the lower river. It flees attacks without fighting back.
export function sideTick(g,u,dt){
  if(u===g.sprite&&g.time>=600){
    if(u.hp){u.hp=0;u.life++;u.burn=null}
    return
  }
  if(!u.hp){
    if(g.time<u.deadUntil)return
    u.max=u.wild.base+150*Math.floor(g.time/60)
    Object.assign(u,u.spawn,{hp:u.max,defeat:null,aggro:null})
    if(u===g.sprite)g.portal.open=false
  }
  if(u!==g.falcon||u.stun>g.time)return
  const attacker=u.aggro
  if(attacker&&(!attacker.hp||dist(attacker,u.spawn)>13))u.aggro=null
  if(u.aggro&&dist(u,attacker)<8&&dist(u,u.spawn)<6){
    const d=dist(u,attacker)||1
    g.walk(u,{x:(u.x-attacker.x)/d,y:(u.y-attacker.y)/d},dt)
  }else if(!u.aggro&&dist(u,u.spawn)>.4){
    g.walkTo(u,u.spawn,dt)
  }
}

export function destination(u,v){
  return v.hp>0&&v.team===u.team&&(v.kind==='tower'||v.kind==='minion')
}
const channelDuration=3
export const portalProgress=(channel,t)=>Math.max(0,Math.min(1,1-(channel.end-t)/channelDuration))

export function beginPortal(g,u,v){
  const p=g.portal
  if(!p.open||p.owner!==u||p.channel||g.time<p.ready||g.time>=600||!u.hp||
    u.stun>g.time||u.busy>g.time||u.beam>g.time||dist(u,g.sprite.spawn)>3||
    !g.units.includes(v)||!destination(u,v))return false
  if(u===g.player)g.input.order=null
  endRecall(u)
  p.channel={u,v,end:g.time+channelDuration,x:u.x,y:u.y}
  return true
}
export function cancelPortal(g,u){
  if(g.portal.channel?.u===u)g.portal.channel=null
}

export function portalTick(g){
  const p=g.portal,t=g.time
  if(t>=600)p.open=false
  const inside=h=>h.hp&&dist(h,g.sprite.spawn)<=3
  if(!p.open||t<p.ready){p.owner=p.channel=null;return}
  if(!p.owner||!inside(p.owner))p.owner=g.heroes.find(inside)||null
  const c=p.channel
  if(!c)return
  const {u,v}=c
  if(p.owner!==u||!destination(u,v)||!g.units.includes(v)||u.stun>t||u.busy>t||u.recall||
    dist(u,c)>.1||u===g.player&&(g.input.attack||g.input.order||g.input.move.x||g.input.move.y)){
    p.channel=null;return
  }
  if(t<c.end)return
  p.channel=null
  if(!open(v.x,v.y))return
  p.owner=null;p.ready=t+30
  u.x=v.x;u.y=v.y;u.route=null
  if(u===g.player)g.onVoice?.('tp')
  g.effect('ring',v,v,'#a9efff',.7,3).portalArrival=true
  g.notice(u.hero.name+' teleported')
  if(u!==g.player){
    u.portalRotation={lane:u.lane,until:t+12}
    u.camp=null
    u.lane=v.lane
    u.step=v.kind==='tower'?(u.team?8-v.tier:v.tier):v.step
  }
}

const threatened=(g,u,r)=>g.enemies(u,r).some(v=>v.hero&&!g.concealed(v,u.team))

export function portalReach(g,u){
  const p=g.portal
  if(!p.open||p.channel||p.owner&&p.owner!==u||g.time<p.ready||u.portalRotation||
    u.hp<u.max*.45||u.retreat||u.recall||u.stun>g.time||u.beam>g.time)return false
  const d=dist(u,g.sprite.spawn)
  return d<=10&&g.time+channelDuration+Math.max(0,d-3)/u.speed<Math.min(600,g.sprite.deadUntil)&&
    !threatened(g,u,11)
}

export function botPortal(g,u,dt=0,call=null){
  const tower=v=>v?.kind==='tower'&&destination(u,v)&&v.lane!==u.lane
  if(call&&!tower(call.objective)||!portalReach(g,u))return false
  const target=call?.objective||g.defenses.filter(v=>tower(v)&&threatened(g,v,v.range))
    .sort((a,b)=>a.tier-b.tier||a.hp/a.max-b.hp/b.max)[0]
  if(!target)return false
  if(dist(u,g.sprite.spawn)>3)g.walkTo(u,g.sprite.spawn,dt)
  else if(g.portal.owner===u&&!(u.busy>g.time))return beginPortal(g,u,target)
  return true
}

export function returnToLane(g,u,home=false){
  const rotation=u.portalRotation
  if(!rotation)return
  if(!home&&u.hp&&(g.time<rotation.until||u.heroCombat>g.time-3||threatened(g,u,14)))return
  u.lane=rotation.lane
  u.portalRotation=u.route=u.camp=null
  let step=1
  if(!home&&u.hp)for(const v of g.defenses){
    if(v.kind==='tower'&&v.hp&&v.team===u.team&&v.lane===u.lane)step=Math.max(step,v.tier)
  }
  u.step=u.team?8-step:step
}
