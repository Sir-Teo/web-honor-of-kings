import {spiritRoutes} from './assets/terrain/spirits.js'
import {brush,inSight} from './vision.js'
import {dist} from './kits.js'
import {clearLine} from './nav.js'

const watchDuration=60,spiritInterval=120
export const dispelDuration=1.5
// PVP_16 trigger radius (1,000 units) projected onto the 111 m battlefield.
export const touchRadius=1/1.11
const travelTime=151/30,watchRadius=16

export function setupSpirits(g){
  g.spirits=spiritRoutes.map(route=>{
    const {team,lane,spawn,path}=route
    const tower=g.defenses.find(u=>u.team===team&&u.lane===lane&&u.tier===2)
    const length=path.reduce((sum,p,i)=>sum+dist(i?path[i-1]:spawn,p),0)
    return {...route,...spawn,tower,length,state:'sealed',contacts:new Map()}
  })
}

const available=u=>u.hp>0
export function spiritVisible(g,s,team){
  if(s.state==='sealed'||s.state==='cooldown')return false
  if(s.team===team)return true
  const patch=brush(s)
  if(patch)return g.heroes.some(u=>u.team===team&&available(u)&&brush(u)===patch)
  return inSight(g,s,team)
}

function advance(s,t){
  let from=s.spawn,left=Math.max(0,(t-s.start)/travelTime)*s.length
  for(const p of s.path){
    const d=dist(from,p)
    s.yaw=Math.atan2(p.x-from.x,p.y-from.y)
    if(left<d){
      s.x=from.x+(p.x-from.x)*left/d
      s.y=from.y+(p.y-from.y)*left/d
      return
    }
    left-=d
    from=p
  }
  Object.assign(s,from)
}

function retire(g,s,hero){
  s.state='cooldown'
  s.ended=g.time
  s.dispelled=!!hero
  s.contacts.clear()
  if(s.zone){
    s.zone.until=g.time
    g.scouts=g.scouts.filter(zone=>zone!==s.zone)
    s.zone=null
  }
  if(!hero)return
  hero.gold++
  if(hero===g.player){
    g.cue(hero,'gold')
    g.notice('Vision Spirit driven away · +1 gold')
  }else if(s.team===g.player.team)g.notice('Your Vision Spirit was driven away')
}

export function tickSpirits(g){
  const t=g.time
  for(const s of g.spirits){
    if(s.tower.hp)continue
    if(s.state==='cooldown'&&t<s.readyAt)continue
    if(s.state==='sealed'||s.state==='cooldown'){
      Object.assign(s,s.spawn,{state:'ready',appeared:t,yaw:s.team?-Math.PI/4:3*Math.PI/4})
    }
    if(s.state==='ready'){
      const ally=g.heroes.find(u=>u.team===s.team&&available(u)&&dist(u,s.trigger)<=touchRadius)
      if(!ally)continue
      Object.assign(s,{state:'running',start:t,until:t+watchDuration,readyAt:t+spiritInterval})
      if(ally===g.player)g.notice('Vision Spirit heading to the jungle')
    }
    if(t>=s.until){retire(g,s);continue}
    if(s.state==='running'){
      advance(s,t)
      if(t<s.start+travelTime)continue
      Object.assign(s,s.path.at(-1),{state:'watching',arrived:t})
      s.zone={x:s.x,y:s.y,team:s.team,range:watchRadius,until:s.until}
      g.scouts.push(s.zone)
    }
    // Each enemy needs continuous contact in this brush. Neither another
    // enemy nor the same hero after a revive can inherit a partial hold.
    for(const u of g.heroes){
      if(u.team===s.team)continue
      if(!available(u)||dist(u,s)>touchRadius||brush(u)!==brush(s)){
        s.contacts.delete(u)
        continue
      }
      const contact=s.contacts.get(u)
      if(!contact||contact.life!==u.life)s.contacts.set(u,{life:u.life,start:t})
      else if(t+1e-8>=contact.start+dispelDuration){retire(g,s,u);break}
    }
  }
}

// A small detour only when the bot is free of combat, orders and camp duties.
export function tendSpirit(g,u,dt){
  if(u.lastFight>g.time-3||u.camp||u.retreat)return false
  for(const s of g.spirits){
    const ally=u.team===s.team
    if(ally?s.state!=='ready':s.state!=='watching'||!spiritVisible(g,s,u.team))continue
    const p=ally?s.trigger:s
    if(dist(u,p)>6||!clearLine(u,p))continue
    if(dist(u,p)>touchRadius/2||!ally&&brush(u)!==brush(s))g.walkTo(u,p,dt)
    return true
  }
  return false
}

export function spiritIcon(s,team){
  return (s.state==='ready'?'watch-':'spirit-')+(team===s.team?'blue':'red')
}
export function spiritDestination(s,team){
  if(s.team===team&&s.state==='ready')return s.trigger
  if(s.team!==team&&s.state==='watching')return s
}
