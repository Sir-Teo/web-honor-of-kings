// Measure actual structure HP lost, excluding damage absorbed by shields.
// First breaches can occur on either side. A dash means the event wasn't
// reached by the cutoff, and those games don't contribute to its median.
import {tickRate,matchSecond} from '../web/match-clock.js'
import {covered,plateWindow} from '../web/structures.js'
import {matchSamples} from './match-samples.mjs'

const tiers=['crystal','high','inner','outer']
const rows=[]
const limit=process.argv.includes('--long')?1800:600
for(const {offset,game:g} of matchSamples(process.argv.includes('--all'))){
  const row={draft:offset,early:0,minion:0,unsupported:0,total:0}
  const hurt=g.hurt.bind(g)
  g.hurt=(u,v,...args)=>{
    if(!v.hp||v.kind!=='tower'&&v.kind!=='base')return hurt(u,v,...args)
    const before=v.hp,cover=covered(g,v)
    const result=hurt(u,v,...args)
    const damage=before-v.hp
    if(damage>0){
      row.total+=damage
      if(u.kind==='minion')row.minion+=damage
      if(!cover)row.unsupported+=damage
      if(v.kind==='base')row.exposed??=g.time
      if(!v.hp){
        row[tiers[v.tier||0]]??=g.time
        if(v.kind==='tower'&&matchSecond(g.time)<plateWindow)row.early++
      }
    }
    return result
  }
  for(let i=0;i<limit*tickRate&&g.winner===null;i++)g.tick(1/tickRate)
  row.ended=g.winner===null?'live':row.crystal?'crystal':'surrender'
  if(g.winner!==null)row.finish=g.time
  rows.push(row)
}
const seconds=t=>t==null?'-':+t.toFixed(1)
const sum=key=>rows.reduce((n,row)=>n+row[key],0)
const percent=(n,d)=>d?(100*n/d).toFixed(1)+'%':'-'
console.table(rows.map(r=>({
  draft:r.draft,outer:seconds(r.outer),inner:seconds(r.inner),high:seconds(r.high),
  exposed:seconds(r.exposed),crystal:seconds(r.crystal),ended:r.ended,finish:seconds(r.finish),early:r.early,
  minions:percent(r.minion,r.total),unsupported:percent(r.unsupported,r.total)
})))
for(const key of ['outer','inner','high','exposed','crystal','finish']){
  const times=rows.map(r=>r[key]).filter(Number.isFinite).sort((a,b)=>a-b)
  const n=times.length
  console.log(key,n+'/'+rows.length,'median seconds',seconds(n?(times[(n-1)>>1]+times[n>>1])/2:null))
}
for(const at of [600,900,1200])if(at<limit){
  console.log('Live at',at,rows.filter(r=>r.finish==null||r.finish>at+1e-8).length)
}
console.log('Live at',limit,rows.filter(r=>r.ended==='live').length,'early towers lost',sum('early'),
  'minion share',percent(sum('minion'),sum('total')),'unsupported share',percent(sum('unsupported'),sum('total')))
