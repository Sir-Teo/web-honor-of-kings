import {advanceTime} from './match-clock.js'
import {defenseStats} from './assets/defense-stats.js'
import {movementScale} from './movement.js'
import {inSpringRange,springSites} from './fountain.js'
import {doubleEnd,shadowDelay} from './double-motion.js'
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
const heroSight=1250/movementScale,minionSight=800/movementScale,towerSight=defenseStats.outer.sight/1000
export const radius=u=>u.hero?heroSight:u.kind==='minion'?minionSight:u.kind==='tower'?towerSight:u.range
function within(p,q,r){
  const x=p.x-q.x,y=p.y-q.y
  return x*x+y*y<=r*r
}

// Fog, actors and particles use one immutable set of circles per draw.
// Keep full precision so points on a sight boundary stay visible.
// Combat and input still query living observers at the instant of the action.
export function frameSight(g){
  let circles=new Float64Array(768)
  let end=0,revision=0,changed
  function add(p,r){
    if(end+3>circles.length){
      const next=new Float64Array(circles.length*2)
      next.set(circles)
      circles=next
    }
    const px=p.x,py=p.y
    if(!changed&&(circles[end]!==px||circles[end+1]!==py||circles[end+2]!==r))changed=true
    circles[end++]=px
    circles[end++]=py
    circles[end++]=r
  }
  function refresh(team){
    const previous=end
    changed=false
    end=0
    add(springSites[team],springSites[team].range)
    const units=team<2&&g.laneCount===g.units.length&&g.teamLiving?g.teamLiving[team]:g.units
    for(let i=0;i<units.length;i++){
      const u=units[i]
      if(u.team===team&&u.hp)add(u,u.hero?heroSight:u.kind==='minion'?minionSight:u.kind==='tower'?towerSight:u.range)
    }
    const scouts=g.scouts
    if(scouts.length){
      const t=g.time
      for(let i=0;i<scouts.length;i++){
        const s=scouts[i]
        if(s.team===team&&s.until>t)add(s,s.range)
      }
    }
    if(changed||end!==previous)revision++
  }
  function sees(p){
    const x=p.x,y=p.y
    for(let i=0;i<end;i+=3){
      const r=circles[i+2]
      const dx=x-circles[i]
      if(dx>r||dx<-r)continue
      const dy=y-circles[i+1]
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
  const px=p.x,py=p.y
  // The attacker is often close enough on its own. This only establishes
  // ordinary vision. Stealth and brush still go through concealed().
  if(observer?.hp&&observer.team===team){
    const r=observer.hero?heroSight:observer.kind==='minion'?minionSight:observer.kind==='tower'?towerSight:observer.range
    const dx=px-observer.x,dy=py-observer.y
    if(dx*dx+dy*dy<=r*r)return true
  }
  if(team<2&&inSpringRange(p,team))return true
  const units=team<2&&g.laneCount===g.units.length&&g.teamLiving?g.teamLiving[team]:g.units
  for(let i=0;i<units.length;i++){
    const u=units[i]
    if(u.team!==team||!u.hp)continue
    const r=u.hero?heroSight:u.kind==='minion'?minionSight:u.kind==='tower'?towerSight:u.range
    const dx=px-u.x
    if(dx>r||dx<-r)continue
    const dy=py-u.y
    if(dx*dx+dy*dy<=r*r)return true
  }
  const scouts=g.scouts
  if(scouts.length){
    const t=g.time
    for(let i=0;i<scouts.length;i++){
      const s=scouts[i]
      if(s.team===team&&s.until>t){
        const r=s.range,dx=px-s.x,dy=py-s.y
        if(dx*dx+dy*dy<=r*r)return true
      }
    }
  }
  return false
}

// Following an invisible caster with a ground circle would give away
// their path. A detached ground spell can stay visible on its own.
export function visibleWarning(g,w,u,forecast=false){
  if(w.magma||w.tremor){
    const caster=w.strike.u
    if(!caster.hp||caster.retired||caster.life!==w.strike.life||g.concealed(caster,u.team))return false
    if(w.magma&&caster.magma!==w.magma)return false
    if(w.tremor&&(caster.tremor!==w.tremor||w.index<w.tremor.stage||!forecast&&w.index!==w.tremor.stage))return false
  }
  if(w.follow){
    const caster=w.follow
    if(!caster.hp||caster.retired||g.concealed(caster,u.team))return false
    if(w.swing){
      if(caster.halberdSlash!==w.swing||caster.life!==w.strike.life)return false
    }else if(w.kind==='dread'?caster.life!==w.strike.life:caster.impactField?.zone!==w)return false
  }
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
  const t=g.time
  if(u.revealed>t)return false
  if(u.hero){
    const patch=brush(u)
    const stealth=u.traceUntil>t||u.hiddenUntil>t
    if(patch||stealth){
      const ux=u.x,uy=u.y
      const defenses=g.defenses
      for(let i=0;i<defenses.length;i++){
        const d=defenses[i]
        if(d.team===team&&d.hp){
          const dx=d.x-ux,dy=d.y-uy
          if(dx*dx+dy*dy<=d.range*d.range)return false
        }
      }
      if(team<2&&inSpringRange(u,team))return false
      if(stealth)return true
      if(u.exposed>t&&(view?view.sees(u):inSight(g,u,team,observer)))return false
      const scouts=g.scouts
      if(scouts.length)for(let i=0;i<scouts.length;i++){
        const s=scouts[i]
        if(s.team===team&&s.until>t){
          const dx=ux-s.x,dy=uy-s.y
          if(dx*dx+dy*dy<=s.range*s.range)return false
        }
      }
      const heroes=g.heroes
      for(let i=0;i<heroes.length;i++){
        const h=heroes[i]
        if(h.team===team&&h.hp&&brush(h)===patch)return false
      }
      return true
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

// A body double has its own visibility. Its caster may already have
// moved into brush, or out of allied vision, before the animation finishes.
export function visibleDouble(g,u,team){
  team=g.visionTeam??team
  const d=u.double
  return !!d&&u.hp>0&&g.time>=d.start+(d.contact==null?0:shadowDelay)&&g.time<d.start+doubleEnd(d.contact)&&
    (u.team===team||inSight(g,d,team))
}
