import {turn,facing,windows,contains} from './aim-windows.js'
import {shape} from './aim.js'
import {clawArea,clawShape,clawContact} from './mech-timing.js'
import {slashArea,slashContact,soulArea,souleaterBox,soulShield} from './lu-bu.js'
import {moonslash,sweepArea,sweepShape,sweep,sweepOrigin} from './ying-timing.js'
import {coversStrike,strikeRange} from './strike-shapes.js'
import {impactTime} from './match-clock.js'
import {targetable} from './targeting.js'

// Match by shape identity. A Starburn dash or early spin must never
// inherit the sweep's aim, even though all three share a button.
export function strikeArea(u,spec){
  if(spec===souleaterBox)return soulArea
  if(spec===clawShape)return clawArea
  if(spec===sweepShape)return sweepArea
  if(spec!==shape(u.hero,0))return
  if(u.hero.id===123)return slashArea
  if(u.hero.id===538)return moonslash
}

// Two heroes can stand at exactly the same point. A zero vector
// collapses both box axes and would turn a forward swing into a circle.
export function strikeFacing(u,v){
  if(v.x||v.y)return v
  if(u.face.x||u.face.y)return {x:u.face.x,y:u.face.y}
  return {x:u.team?-1:1,y:0}
}

function contactTime(area,t,u){
  if(area===soulArea)return t
  if(area===sweepArea&&u.star?.returnAt>t)t=impactTime(t,u.star.returnAt-t)
  const delay=area===slashArea?slashContact:area===clawArea?clawContact:
    area===sweepArea?sweep.hit:moonslash.hits[0]
  return impactTime(t,delay)
}

function eligible(e,area,at){
  if(e.invulnerable>at||e.shroud>at)return false
  // Lu Bu enchants himself on hero contact. Souleater collects a
  // soul even if physical immunity prevents the damage.
  return !(e.immune>at)||area===slashArea||area===soulArea
}

function candidates(g,u,area,origin,hidden,predict){
  const result=[],at=contactTime(area,g.time,u),radius=strikeRange(area)+1e-8
  // Only Souleater benefits from adding soldiers and jungle monsters.
  const pool=area===soulArea?g.enemies(u,radius,origin):g.heroes
  for(const e of pool){
    if(e.team===u.team||e.kind==='tower'||e.kind==='base'||!targetable(e,g.time))continue
    // A bot can lead a visible runner by up to nine units.
    if(Math.hypot(e.x-origin.x,e.y-origin.y)>radius+(predict?9:0))continue
    if(hidden(e)||!eligible(e,area,at))continue
    const p=predict&&e.hero?predict(e):e
    if(!predict||Math.hypot(p.x-origin.x,p.y-origin.y)<=radius)result.push({e,p})
  }
  return result
}

export function strikeAim(g,u,area,target,original,predict){
  const origin=area===sweepArea?sweepOrigin(u,2)||u:u
  const contacts=candidates(g,u,area,origin,e=>g.concealed(e,u.team),predict)
  if(contacts.length<2)return
  const primary=contacts.find(c=>c.e===target)
  if(!primary||!coversStrike(area,origin,original,primary.p))return
  // A bot that can catch a moving target even if it stops should keep
  // both positions covered. A manual tap uses visible positions only.
  const retain=predict&&coversStrike(area,origin,original,target)
  const cuts=[]
  for(const c of contacts)c.ranges=windows(cuts,area,origin,c.p)
  const stopped=retain&&windows(cuts,area,origin,target)
  if(!cuts.length||!primary.ranges.length)return
  function score(angle){
    let heroes=0,hits=0
    for(const {e,p,ranges} of contacts){
      const hit=angle==null?coversStrike(area,origin,original,p):contains(ranges,angle)
      if(!hit)continue
      hits++
      if(e.hero)heroes++
    }
    // One more hero always outweighs topping up the three-soul shield.
    return heroes*4+(area===soulArea?Math.min(3,hits):0)
  }
  let best=score(),room=0,alignment=-Infinity,result
  cuts.sort((a,b)=>a-b)
  for(let i=0;i<cuts.length;i++){
    const width=(cuts[i+1]??cuts[0]+turn)-cuts[i]
    if(width<1e-8)continue
    const angle=(cuts[i]+width/2)%turn
    if(!contains(primary.ranges,angle)||stopped&&!contains(stopped,angle))continue
    const v=facing(angle)
    const rank=score(angle),dot=v.x*original.x+v.y*original.y
    if(rank>best||result&&rank===best&&(width>room+1e-8||Math.abs(width-room)<1e-8&&dot>alignment)){
      best=rank
      room=width
      alignment=dot
      result=v
    }
  }
  return result
}

// Never resolve hits to predict them. In particular, a visible Shroud
// cannot supply a soul, and previewing a skill must not consume it.
export function strikePreview(g,area,v,hidden,origin){
  const u=g.player
  origin??=(area===sweepArea&&sweepOrigin(u,2))||u
  const targets=[]
  for(const {e} of candidates(g,u,area,origin,hidden)){
    if(coversStrike(area,origin,v,e))targets.push(e)
  }
  const souls=area===soulArea?Math.min(3,targets.length):0
  return {targets,souls,shield:souls?soulShield(u,souls):0}
}
