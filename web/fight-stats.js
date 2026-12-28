import {matchSecond} from './match-clock.js'
export const fightMetrics=['damage','taken','healing']

// Store the running scoreboard counters at the last hit in each active
// second. Multi-hit attacks update a single entry, even across deaths.
// Round the cumulative total once so small hits still add up.
export function recordFight(u,key,time){
  const track=u.fights?.[key]
  if(!track)return
  const second=matchSecond(time),total=Math.floor(u[key])
  if(track.at(-1)===total)return
  if(track.at(-2)===second)track[track.length-1]=total
  else track.push(second,total)
}

function through(track,second){
  let start=0,end=track.length/2
  while(start<end){
    const mid=(start+end)>>>1
    if(track[2*mid]<=second)start=mid+1
    else end=mid
  }
  return start?track[2*start-1]:0
}

// Include both displayed seconds, including hits during the final partial
// second of play. Display each hero's share of their own team's total.
export function fightStats(heroes,key,from,to){
  return [0,1].map(team=>{
    const rows=heroes.filter(u=>u.team===team).map(u=>{
      const track=u.fights[key]
      return {u,value:through(track,to)-through(track,from-1)}
    })
    const total=rows.reduce((sum,row)=>sum+row.value,0)
    for(const row of rows)row.share=total?row.value/total:0
    return {rows,total}
  })
}

// Invalid or older time series should never make the rest of a saved
// match inaccessible. A comparison requires all participants' counters.
export function savedFights(u,end){
  const copy={},lastSecond=matchSecond(end)
  for(const key of fightMetrics){
    const track=u.fights?.[key]
    if(!Array.isArray(track)||track.length%2||track.length>2*(lastSecond+1))return
    let last=-1,value=0
    for(let i=0;i<track.length;i+=2){
      const second=track[i],total=track[i+1]
      if(!Number.isSafeInteger(second)||second<=last||second>lastSecond||
        !Number.isSafeInteger(total)||total<value)return
      last=second;value=total
    }
    if(value!==Math.floor(u[key]))return
    copy[key]=track.slice()
  }
  return copy
}
