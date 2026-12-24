import {advanceTime} from './match-clock.js'
import {movementScale} from './movement.js'
import {insideFountain} from './fountain.js'
import {fountains,fountainRadius} from './assets/terrain/fountain.js'
import {doubleDuration} from './double-motion.js'
import {width,origin,step,spans,edges} from './assets/terrain/brush.js'

// Map 100 browser units onto the 111 m scene. The package stores four
// triangles per square, in +Z, +X, -Z, -X order. World Z runs up the map.
const scale=1110/step,offset=-origin/step
const grass=new Uint8Array(width*width*4)
for(const [id,start,end] of spans)grass.fill(id,start,end)
export function brush(p){
  if(!(p.x>=0&&p.x<100&&p.y>=0&&p.y<100))return 0
  const x=offset+(p.x-50)*scale,z=offset+(50-p.y)*scale
  const col=Math.floor(x),row=Math.floor(z)
  const dx=x-col-.5,dz=z-row-.5
  const sector=Math.abs(dz)>=Math.abs(dx)?(dz>=0?0:2):(dx>=0?1:3)
  return grass[(row*width+col)*4+sector]
}

// The hull of a concave patch includes exposed ground. Test the actual
// outer segments, in half-cell coordinates, including diagonal cuts.
const edgeDistance=(.45*scale*2)**2
export function brushEdge(p){
  const patch=brush(p)
  if(!patch)return false
  const x=2*(offset+(p.x-50)*scale),z=2*(offset+(50-p.y)*scale)
  for(const [ax,az,bx,bz] of edges[patch]){
    const dx=bx-ax,dz=bz-az
    const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)))
    if((x-ax-t*dx)**2+(z-az-t*dz)**2<=edgeDistance)return true
  }
  return false
}
// Ordinary tower vision reaches beyond the firing ring. Only the inner
// area can reveal hidden heroes. Observers share these radii with the map.
const heroSight=1250/movementScale,minionSight=800/movementScale,towerSight=1000/movementScale
export const radius=u=>u.hero?heroSight:u.kind==='minion'?minionSight:u.kind==='tower'?towerSight:u.range
function within(p,q,r){
  const x=p.x-q.x,y=p.y-q.y
  return x*x+y*y<=r*r
}

// Fog, actors and particles use one immutable set of circles per draw.
// Keep full precision so points on a sight boundary stay visible.
// Combat and input still query living observers at the instant of the action.
export function frameSight(g){
  const circles=[]
  let end=0,revision=0,changed
  function add(p,r){
    if(!changed&&(circles[end]!==p.x||circles[end+1]!==p.y||circles[end+2]!==r))changed=true
    circles[end++]=p.x
    circles[end++]=p.y
    circles[end++]=r
  }
  function refresh(team){
    const previous=end
    changed=false
    end=0
    add(fountains[team],fountainRadius)
    for(const u of g.units)if(u.team===team&&u.hp)add(u,radius(u))
    for(const s of g.scouts)if(s.team===team&&s.until>g.time)add(s,s.range)
    if(changed||end!==previous)revision++
  }
  function sees(p){
    const x=p.x,y=p.y
    for(let i=0;i<end;i+=3){
      const dx=x-circles[i],dy=y-circles[i+1],r=circles[i+2]
      if(dx*dx+dy*dy<=r*r)return true
    }
    return false
  }
  function each(draw){
    for(let i=0;i<end;i+=3)draw(circles[i],circles[i+1],circles[i+2])
  }
  return {refresh,sees,each,get revision(){return revision}}
}

// The observer keeps blue/red artwork fixed while looking through either
// team's fog. Only the presentation object carries a visionTeam override.
export const sightTeam=g=>g.visionTeam??g.player.team
export const fullSight=g=>g.replay&&g.visionTeam==null

// Long-range projectiles and destinations stay visible to the launching
// team. The other team sees only the portions that cross its sight.
export function teamEffectVisible(g,team,p){
  const side=sightTeam(g)
  return fullSight(g)||team===side||inSight(g,p,side)
}

export function defeatVisible(g,d){
  if(!d)return false
  if(g.visionTeam!=null&&d.sight!=null)return !!(d.sight&(1<<g.visionTeam))
  if(g.botPlayer&&g.replay)return g.visionTeam==null||!!(g.visionTeam?d.redVisible:d.visible)
  return !!d.visible
}

export function inSight(g,p,team,observer){
  team=g.visionTeam??team
  // The attacker is often close enough on its own. This only establishes
  // ordinary vision. Stealth and brush still go through concealed().
  if(observer?.hp&&observer.team===team&&within(p,observer,radius(observer)))return true
  if(team<2&&insideFountain(p,team))return true
  for(const u of g.units){
    if(u.team===team&&u.hp&&within(p,u,radius(u)))return true
  }
  return g.scouts.some(s=>s.team===team&&s.until>g.time&&within(p,s,s.range))
}

// Following an invisible caster with a ground circle would give away
// their path. A detached ground spell can stay visible on its own.
export function visibleWarning(g,w,u){
  if(w.follow&&(!w.follow.hp||w.follow.impactField?.zone!==w||g.concealed(w.follow,u.team)))return false
  return inSight(g,w,u.team,u)
}

// A hostile action briefly defeats brush cover. It grants no map vision
// of its own. A missile may still be in flight after its caster respawns.
export function exposeAttack(g,u,target,life=u.life){
  if(u.hp&&u.life===life&&target&&target.team<2&&target.team!==u.team)
    u.exposed=advanceTime(g.time,1)
}

export function concealed(g,u,team,view,observer){
  if(team===u.team||team===2||u.kind==='base'||u.kind==='tower')return false
  if(u.revealed>g.time)return false
  if(u.hero){
    const patch=brush(u)
    const stealth=u.traceUntil>g.time||u.hiddenUntil>g.time
    if(patch||stealth){
      if(g.defenses.some(d=>d.team===team&&d.hp&&within(d,u,d.range)))return false
      if(team<2&&insideFountain(u,team))return false
      if(stealth)return true
      if(u.exposed>g.time&&(view?view.sees(u):inSight(g,u,team,observer)))return false
      if(g.scouts.some(s=>s.team===team&&s.until>g.time&&within(u,s,s.range)))return false
      return !g.heroes.some(h=>h.team===team&&h.hp&&brush(h)===patch)
    }
  }
  return !(view?view.sees(u):inSight(g,u,team,observer))
}

// Record the edge warning with the visibility state. Interpolating positions
// between replay samples can move a hero across a brush boundary too early.
const coverStates=[false,true].map(hidden=>[false,true].map(edge=>({hidden,edge})))
export function brushStatus(g,u){
  if(g.replay)return u.replayCover
  if(!u.hp||!brush(u))return null
  return coverStates[+g.concealed(u,1-u.team)][+brushEdge(u)]
}

// Record what the opposing team can actually see. An active item alone
// cannot tell whether true sight, a structure or a reveal overrides it.
export function coverStatus(g,u){
  if(g.replay)return u.replayCover
  if(u.hp&&u.traceUntil>g.time)return coverStates[+g.concealed(u,1-u.team)][0]
  return brushStatus(g,u)
}

// A body double is a stationary skill effect. Its caster may already have
// moved into brush, or out of allied vision, before the animation finishes.
export function visibleDouble(g,u,team){
  team=g.visionTeam??team
  const d=u.double
  return !!d&&u.hp>0&&g.time>=d.start&&g.time<d.start+doubleDuration&&
    (u.team===team||inSight(g,d,team))
}
