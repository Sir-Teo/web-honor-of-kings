import {daybreakBonus} from './daybreak.js'
import {leadAim,kite} from './bot-combat.js'
import {basicReady} from './attack-speed.js'
import {opponentLevel,reactionTime} from './difficulty.js'
import {dist} from './kits.js'
import {shotForecast} from './shot-forecast.js'
import {intercept,sunBox,rocketBox} from './projectiles.js'
import {liveCall} from './signals.js'
import {focusBonus} from './score-signals.js'

// A distant shooter need not be one of the two allies walking to a ping.
// Respect the player's other orders and leave the local rotation in charge
// when the marksman is under pressure.
export function coverFire(g,u,order){
  const t=g.time,slot=u.hero.id===169?2:1
  if(g.practice||u.nextScan>t||u.busy>t||!u.ranks[slot]||u.cd[slot]>t||u.mana<u.hero.cost[slot]||
    u.heroCombat>t-2||u.recall||u.retreat||u.silence>t||order?.type==='retreat'||order?.type==='caution'||
    opponentLevel(g,u)==='Easy')return false
  u.nextScan=t+.15
  if(g.defenses.some(d=>d.team!==u.team&&d.hp&&!(d.stun>t)&&dist(u,d)<=d.range))return false
  const visible=[]
  for(const e of g.heroes){
    if(e.team===u.team||!e.hp||g.concealed(e,u.team))continue
    if(dist(u,e)<=14)return false
    visible.push(e)
  }
  const call=u.team===g.player.team&&liveCall(g)?g.call:null
  const shape=slot===2?sunBox:rocketBox
  let direction,best=-Infinity
  for(const v of visible){
    const track=v.observed
    if(!track||track.life!==v.life||t-track.at>.15||!(t-track.since>=reactionTime(g,u))||
      v.invulnerable>t)continue
    const called=call?.type==='attack'&&call.heroTarget===v
    const d=dist(u,v)
    const aim=leadAim(g,u,v,slot,d,30)||{x:(v.x-u.x)/d,y:(v.y-u.y)/d,distance:d}
    const distance=Math.max(0,aim.distance-shape.front)
    const forecast=shotForecast(g,u,v,distance)
    const finish=forecast.lethal
    if(!finish){
      // Reserve Shark Cannon for a finishing shot. A long arrow can also
      // set up an allied engagement or peel an attacker off a teammate.
      if(!forecast.stun||!g.heroes.some(a=>a!==u&&a.team===u.team&&a.hp&&!a.recall&&
        (called||a.heroCombat>t-3)&&dist(a,v)<=12))continue
    }
    // Other heroes can take the hit. Only test visible blockers here.
    // Flight uses the real collision sweep, even after vision is lost.
    const ray={u,x:u.x,y:u.y,dx:aim.x,dy:aim.y}
    if(intercept(g,ray,distance,shape,visible.filter(e=>e!==v)))continue
    const score=(called?10:0)+(finish?5:0)+focusBonus(g,u,v)+(v.stun>t?1:0)-v.hp/v.max-d/150
    if(score>best){direction=aim;best=score}
  }
  return !!direction&&g.cast(u,slot,direction)
}

// Keep a visible opponent at the far side of basic range while clearing
// the wave. Never walk out of reach of the next last hit.
export function farmSpacing(g,u,m,dt){
  if(u.hero.lane!=='Farm Lane'||u.lane!==2||u.roam||g.practice||
     m.kind!=='minion'||m.lane!==2||u.hero.range<=5||
     basicReady(u,g.time)||!u.action?.startsWith('Atk')||
     opponentLevel(g,u)==='Easy')return false
  let threat,nearest=u.range+daybreakBonus(u,g.time)
  if(dist(u,m)>nearest)return false
  for(const h of g.heroes){
    if(h.team===u.team||!h.hp||h.hp<h.max*.25||h.stun>g.time)continue
    const d=dist(u,h)
    if(d>=nearest||g.concealed(h,u.team,null,u))continue
    const track=h.observed
    const closing=track?.speed&&track.life===h.life&&g.time-track.at<=.15&&
      (u.x-h.x)*track.dx+(u.y-h.y)*track.dy>d*.5
    if(!closing&&!(u.heroCombat>g.time-3))continue
    threat=h
    nearest=d
  }
  if(!threat)return false
  kite(g,u,threat,nearest,dt,m)
  return true
}
