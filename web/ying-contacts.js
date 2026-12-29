import {preDashPoint,projectilePoint} from './kaizer.js'
import {halberdPosition,rimRecovery,arenaRadius,sweepContact,sweepHealing} from './lu-bu.js'
import {coversStrike} from './strike-shapes.js'
import {dist} from './kits.js'
import {impactTime} from './match-clock.js'
import {projectSpellSequence} from './team-aid.js'

// Starburn runs before Tempest moves. The two cuts and Cloudchaser run
// afterwards. A successful launch permanently cancels a committed dash.
export function spearMotion(g,v){
  if(!v.tempestDash&&!v.halberd)return
  return {
    sample(at,area,origin,dir,early=false){
      const p=this.stopped??(early?preDashPoint:projectilePoint)(g,v,at)
      if(area){
        if(!p){
          if(coversStrike(area,origin,dir,v)||coversStrike(area,origin,dir,halberdPosition(v,at)))this.dodge=true
        }else if(v.tempestDash&&!this.miss&&coversStrike(area,origin,dir,v)&&
          !coversStrike(area,origin,dir,p))this.miss=p
      }
      return p
    }
  }
}

export function markSpear(view,v,hit,motion){
  if(hit){
    if(hit.point!==v&&(v.halberd||dist(v,hit.point)>1e-8)){
      hit.position=hit.point
      view.trails.push({target:v,p:hit.point,inside:true})
    }
  }else if(motion.dodge)view.dodges.push(v)
  else if(motion.miss){
    const trail={target:v,p:motion.miss,inside:false}
    view.trails.push(trail)
    view.misses.push(trail)
  }
}

export function spearCaption(view){
  const {contacts,dodges,misses}=view
  for(const hit of contacts.values())if(hit.position)view.description+=hit.target.halberd?' · Landing':' · Dash path'
  const text=dodges.length?dodges[0].hero.name+' dodges':misses.length?misses[0].target.hero.name+' dashes clear':null
  if(text){
    if(!contacts.size)view.hint=text
    view.description+=' · '+text
  }
  return view
}

// Starburn's pass and stabs can cross an arena rim between hits.
// The spear scans before Lu Bu's sweep or rim check on a shared tick.
export function starRecovery(g,v,star,hits){
  if(!v.halberd&&!v.arena)return
  const position=at=>star.preview(star,at),end=hits.at(-1).at
  const rim=rimRecovery(g,v,g.player,position,end)
  const heals=rim?[rim]:[]
  const sweep=v.halberd?v.halberd.start+sweepContact:v.halberdSlash?.sweep&&v.halberdSlash.at
  if(sweep){
    const at=impactTime(g.time,sweep-g.time),p=g.player
    if(at<=end&&!(p.shroud>at||p.invulnerable>at||p.untargetableUntil>at)&&
      dist(position(at),v.halberd?.to??v)<=arenaRadius+1e-8)
      heals.push({at,u:v,rimHeal:sweepHealing(v,(v.halberd??v.arena).rank,true)})
  }
  if(heals.length)return projectSpellSequence(g,v,[...hits,...heals].sort((a,b)=>a.at-b.at))
}
