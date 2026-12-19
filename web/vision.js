import {insideFountain} from './fountain.js'
import {doubleDuration} from './double-motion.js'
import {side,spans} from './assets/terrain/brush.js'

const grass=new Uint8Array(side*side)
for(const [id,start,end] of spans)grass.fill(id,start,end)
export function brush(p){
  if(p.x<0||p.x>=100||p.y<0||p.y>=100)return 0
  return grass[Math.floor(p.y*side/100)*side+Math.floor(p.x*side/100)]
}
// Measure against the same cells used by concealment. A diagonal gap
// counts only when the warning radius actually reaches its corner.
export function brushEdge(p){
  const patch=brush(p)
  if(!patch)return false
  const x=p.x*side/100,y=p.y*side/100,r=.45*side/100
  for(let row=Math.floor(y-r);row<=y+r;row++){
    for(let col=Math.floor(x-r);col<=x+r;col++){
      if(col>=0&&col<side&&row>=0&&row<side&&grass[row*side+col]===patch)continue
      const dx=Math.max(col-x,0,x-col-1),dy=Math.max(row-y,0,y-row-1)
      if(dx*dx+dy*dy<=r*r)return true
    }
  }
  return false
}
export const radius=u=>u.hero?16:u.kind==='minion'?9:u.range
function within(p,q,r){
  const x=p.x-q.x,y=p.y-q.y
  return x*x+y*y<=r*r
}

export function inSight(g,p,team){
  if(team<2&&insideFountain(p,team))return true
  for(const u of g.units){
    if(u.team===team&&u.hp&&within(p,u,radius(u)))return true
  }
  return g.scouts.some(s=>s.team===team&&s.until>g.time&&within(p,s,s.range))
}

export function concealed(g,u,team){
  if(team===u.team||team===2||u.kind==='base'||u.kind==='tower')return false
  if(u.revealed>g.time)return false
  if(u.hero){
    const patch=brush(u)
    const stealth=u.traceUntil>g.time||u.hiddenUntil>g.time
    if(patch||stealth){
      if(g.defenses.some(d=>d.team===team&&d.hp&&within(d,u,d.range)))return false
      if(team<2&&insideFountain(u,team))return false
      if(stealth)return true
      if(u.exposed>g.time)return false
      if(g.scouts.some(s=>s.team===team&&s.until>g.time&&within(u,s,s.range)))return false
      return !g.heroes.some(h=>h.team===team&&h.hp&&brush(h)===patch)
    }
  }
  return !inSight(g,u,team)
}

// A body double is a stationary skill effect. Its caster may already have
// moved into brush, or out of allied vision, before the animation finishes.
export function visibleDouble(g,u,team){
  const d=u.double
  return !!d&&u.hp>0&&g.time>=d.start&&g.time<d.start+doubleDuration&&
    (u.team===team||inSight(g,d,team))
}
