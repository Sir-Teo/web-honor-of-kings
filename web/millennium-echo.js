import {echoRise,echoRadius} from './devara-motion.js'
import {devaraActions} from './assets/devara-actions.js'
import {enemyDistance} from './targeting.js'
import {halberdPoint} from './lu-bu.js'
import {open} from './nav.js'

// The five strikes are spaced evenly across the exported rise animation.
export const boltCount=5
export const boltDelay=i=>i*echoRise/boltCount
export const boltRange=devaraActions.echo.search/1000
export const boltPower=(rank,magic)=>100+50*rank+.22*magic
export const boltShield=(rank,u)=>160+80*rank+.025*(u.bonus?.health||0)
export const landingPower=(rank,magic)=>200+100*rank+.45*magic
export const echoLanding=u=>open(u.x,u.y)?u:u.landing

// Resolve each scan separately. Missing a bolt during flight never
// excludes a hero from a later bolt or the landing shock wave.
export function echoPoint(e,at,position){
  return e.halberd?halberdPoint(e,at):position?position(e,at):e
}

// Heroes take priority even over a closer soldier that has never been
// struck. Break ties within each group by distance, then spawn order.
export function nextBolt(g,u,struck,origin=u,hidden,at=g.time,position){
  let best,priority=Infinity,nearest=Infinity
  for(const e of g.units){
    if(e.kind==='tower'||e.kind==='base')continue
    if(e.team===u.team||!e.hp)continue
    const point=at===g.time?e:echoPoint(e,at,position)
    if(!point)continue
    const d=enemyDistance(u,e,origin,boltRange,at,point)
    if(d<0||hidden?.has(e))continue
    const rank=(e.hero?0:2)+(struck?.has(e)?1:0)
    if(rank<priority||rank===priority&&d<nearest){
      best=e;priority=rank;nearest=d
    }
  }
  return best
}

export function inLanding(u,e,center,t,p){
  return !!p&&e.kind!=='tower'&&e.kind!=='base'&&enemyDistance(u,e,center,echoRadius,t,p)>=0
}
