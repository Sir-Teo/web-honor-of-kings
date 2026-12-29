import {ramFrames,ramHit,ramPreview} from './lian-po-release.js'
import {tremorPower} from './lian-po.js'
import {tickRate,impactTime} from './match-clock.js'
import {ramDistance,ramWidth,ramDepth} from './lian-po-timing.js'
import {brandPoint,projectilePoint} from './kaizer.js'
import {dist} from './kits.js'
import {sweepGuide} from './sweep-aim.js'

// A fist or a planted Slam can burn a block before the dash gets there.
// The sweep resolves first on a tie. Price only the Ram's own HP loss.
function preceding(g,v,frames,points,hit){
  const u=g.player,hits=[]
  if(!u.tremor&&!u.magma)return hits
  for(const w of g.warnings){
    if(w.strike?.u!==u||!(w.magma&&w.magma===u.magma||w.tremor&&w.tremor===u.tremor))continue
    const at=impactTime(g.time,w.at-g.time)
    if(at>=hit.at||v.untargetableUntil>at)continue
    const n=Math.round((at-g.time)*tickRate)
    const center=w.tremor?frames[n]?.p??w:w
    const point=v.halberd||v.tempestDash?projectilePoint(g,v,at):points?.[n]??v
    if(!point)continue
    const gap=dist(point,center)
    if(gap>w.radius)continue
    const power=w.magma?w.strike.power(point):tremorPower(u,v,w.tremor.rank,w.index,gap)
    hits.push({u,at,slot:w.strike.slot,spell:true,power,attackPoint:center,stun:w.strike.stun})
  }
  return hits
}

export function ramGuide(g,hidden){
  const {player:u,input:i,time:t}=g
  if(u.hero.id!==105||g.botPlayer||g.replay||!u.hp||g.winner!=null||i.cancel||i.castError)return
  const plan=ramPreview(g)
  if(!plan&&(!u.sweepDash||u.magma||u.tremor||i.preview||i.aiming||i.bufferedSkill))return
  const dash=plan?.dash??u.sweepDash
  const ticks=Math.ceil((dash.end-t)*tickRate-1e-8)
  const frames=ramFrames(g,ticks,plan)
  if(!frames?.length)return
  const reach=ramDistance+Math.hypot(ramWidth,ramDepth)
  return sweepGuide(g,hidden,{plan,frames,dash,origin:dash.wave.p,reach,hitAt:ramHit,preceding,dashPoint:brandPoint})
}
