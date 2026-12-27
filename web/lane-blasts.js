import {afterglowScale,afterglowSlow,sunSlow} from './hou-yi.js'
import {bombRadius,slowOrdnance} from './luban.js'
import {impactTime} from './match-clock.js'

const friendly=(u,team)=>u?.team===team&&!u.retired
const releasedSun=(w,team)=>w.kind==='afterglow'&&friendly(w.strike?.u,team)
const aimedBomb=(b,team)=>(b.kind==='grenade'||b.kind==='air')&&friendly(b.u,team)

export function pendingBlasts(g,team){
  return !g.replay&&(g.warnings.some(w=>releasedSun(w,team))||g.bombs.some(b=>aimedBomb(b,team)))
}

// The HUD may supply one hypothetical cast. A released field keeps its
// existing place in the impact order, even while its guide is visible.
export function laneBlasts(g,team,seconds,zones,aim){
  if(g.replay)return
  const sun=[],bombs=[],end=g.time+seconds+1e-8
  function add(zone,source){
    if(zone.at>end)return
    zone.at=impactTime(g.time,zone.at-g.time)
    if(aim&&source===aim.source)zone.mark=aim.mark
    zones.push(zone)
    const list=zone.kind==='afterglow'?sun:bombs
    list.push(zone)
  }
  for(const w of g.warnings)if(releasedSun(w,team))
    add({kind:w.kind,at:w.at,center:w,radius:w.radius,...w.strike},w)
  // Air Support chooses its landing site on each scan. Only predict
  // bombs already marked, never sample a future random target.
  for(const b of g.bombs)if(aimedBomb(b,team))
    add({kind:b.kind,at:b.at,center:b.center,radius:bombRadius(b.kind),u:b.u,rank:b.rank,damage:b.damage},b)
  if(aim&&!aim.source)add({...aim})
  if(!sun.length&&!bombs.length)return
  const last=Math.max(...sun.map(z=>z.at),...bombs.map(z=>z.at))
  function resolve(frame,hit,list){
    for(const z of list){
      if(Math.abs(frame.time-z.at)>1e-8)continue
      const magic=z.kind==='afterglow'
      for(const b of frame.enemies(z.u,z.radius,z.center)){
        if(!b.hp)continue
        const hp=b.hp,power=magic?z.power(b):z.damage
        if(!hit(z.u,b,power,magic?'sun':'ordnance',{magic}))continue
        if(b.kind!=='minion')continue
        if(magic)sunSlow(frame,b,afterglowSlow(z.rank,afterglowScale(z.center,b)),2)
        else slowOrdnance(frame,b,z.kind,z.rank)
        if(hp>b.hp)z.mark?.(b,hp)
      }
    }
  }
  return {last,sun,bombs,resolve}
}
