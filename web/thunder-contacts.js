import {thunderSlices,echoTarget,echoDelay,echoLimit,echoDamage} from './devara.js'
import {coversStrike} from './strike-shapes.js'
import {targetable} from './targeting.js'
import {halberdPoint,takeoffTick} from './lu-bu.js'
import {dist} from './kits.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'

// The primary bolt has a separate lock. Its released wave keeps travelling
// along the original direction, widening in Legacy and striking each unit once.
export function waveContact(g,h,p,visible,point=h){
  const {origin,dir,wave}=p
  let last=p.age
  if(!h.hp||h.retired||p.seen.has(h))return
  // Allies know their own wave at release. An opponent must first see
  // its leading edge, which appears after the launch delay.
  if(visible){
    if(last<wave.launch)return
    let tip
    thunderSlices(wave,last,last,(_,hi)=>{tip={x:origin.x+hi*dir.x,y:origin.y+hi*dir.y}})
    if(!tip||!visible(tip,p.u))return
  }
  for(let i=1;last+1e-6<wave.launch+wave.span;i++){
    const at=advanceTime(g.time,i/tickRate),age=(at-p.at)*1000
    if(age+1e-6<wave.launch)continue
    let hit=false
    const pos=h.halberd?halberdPoint(h,at):typeof point==='function'?point(at):point
    if(pos&&targetable(h,at))thunderSlices(wave,last,age,(lo,hi,width)=>{
      if(coversStrike({lo,hi,width},origin,dir,pos))hit=true
    })
    if(hit)return {at,u:p.u,source:p,power:.75*p.bonus,magic:true,secondary:true}
    last=age
  }
}

// The first arc lands with the locked bolt. Later links run as queued
// effects and keep their own origin even after the primary disappears.
export function echoContact(g,h,shot,at,team,from=shot.v,struck,until=Infinity,landing){
  const t=g.time
  if(g.concealed(from,team))return
  if(!struck&&(from.kind==='tower'||from.kind==='base'||
     at>=takeoffTick(from,t)||!targetable(from,advanceTime(t,1/tickRate),shot.life)||from.recall>t&&from.recall<at-1e-8))return
  const seen=new Set(struck??[from])
  if(seen.has(h))return
  // Keep unit identity and tie order intact. Flash cancels only the
  // moving hero's Recall. Eligibility can change between bounces.
  const visible=e=>!g.concealed(e,team)&&(landing&&e===h||!(e.recall>t&&e.recall<at-1e-8))
  while(seen.size<echoLimit&&at<=until+1e-8){
    const p=typeof landing==='function'?landing(at):landing
    const position=p&&(e=>e===h?p:e)
    from=echoTarget(g,shot.u,from,seen,visible,position,p?dist(h,p):0,at)
    if(!from)return
    if(from===h)return {at,u:shot.u,source:shot,power:echoDamage(shot.damage),secondary:true}
    seen.add(from)
    at=impactTime(at,echoDelay)
  }
}
