// Measure Mirror Domain casts in the same drafts as the lane economy checks.
// Observe the real casts and damage calls without changing AI or match clocks.
import {matchSamples} from './match-samples.mjs'
import {tickRate} from '../web/match-clock.js'

const totals={casts:0,opening:0,late:0,misses:0,marks:0,contacts:0}
for(const {game:g,offset} of matchSamples(process.argv.includes('--all'))){
  const waves=new Map(),bot=g.heroBot.bind(g),hurt=g.hurt.bind(g)
  function record(u){
    const wave=u.mirror
    if(!waves.has(wave))waves.set(wave,{u,at:g.time,marks:new Set(),contacts:0})
    return waves.get(wave)
  }
  g.hurt=(u,v,damage,magic,pure,secondary,cause,...rest)=>{
    if(cause==='Roaming'&&u.mirror)record(u).contacts++
    return hurt(u,v,damage,magic,pure,secondary,cause,...rest)
  }
  g.heroBot=(u,dt)=>{
    const before=u.mirror
    bot(u,dt)
    if(u.mirror&&u.mirror!==before)record(u).opening=u.mirror.hit
  }
  const seen=new WeakMap()
  for(let i=0;i<600*tickRate&&g.winner===null;i++){
    g.tick(1/tickRate)
    for(const h of g.heroes){
      if(!h.mirrorRevealedUntil||seen.get(h)===h.mirrorRevealedUntil)continue
      seen.set(h,h.mirrorRevealedUntil)
      for(const [wave,row] of waves){
        if(row.u.team!==h.team&&wave.end===h.mirrorRevealedUntil)row.marks.add(h)
      }
    }
  }
  for(const [wave,row] of waves){
    const result=row.opening?'opening':wave.hit?'late':'misses'
    totals.casts++
    totals[result]++
    totals.marks+=row.marks.size
    totals.contacts+=row.contacts
    if(process.argv.includes('--details'))console.log(offset,row.u.hero.name,row.at.toFixed(2),result,
      row.marks.size,'marked',row.contacts,'contacts')
  }
}
console.log(totals)
