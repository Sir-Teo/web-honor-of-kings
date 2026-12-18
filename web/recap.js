import {bossName} from './river.js'

const windowSeconds=10

function attacker(u){
  if(u.hero)return u.hero.name
  if(u.boss)return bossName(u)
  if(u.wild)return u.wild.name
  if(u.buff)return 'Golem'
  if(u.vanguard)return 'Vanguard'
  return {tower:'Tower',base:'Crystal',minion:'Minions'}[u.kind]||'Monster'
}

export function incoming(g,u,amount,type,cause){
  const hits=g.incoming??=[]
  while(hits.length&&hits[0].at<g.time-windowSeconds)hits.shift()
  hits.push({at:g.time,source:attacker(u),id:u.hero?.id,amount,type,cause})
}

// Sample the union of disabling effects before the clock advances, so
// cleansing, early death and overlapping effects don't inflate the timer.
export function sampleControl(g,dt){
  const p=g.player,t=g.time
  const end=Math.min(t+dt,Math.max(p.stun,p.silence))
  if(!p.hp||end<=t)return
  const spans=g.controlSpans??=[]
  while(spans.length&&spans[0].end<t-windowSeconds)spans.shift()
  const last=spans.at(-1)
  if(last?.end===t)last.end=end
  else spans.push({start:t,end})
}

export function finishRecap(g){
  const hits=g.incoming,spans=g.controlSpans||[]
  g.incoming=[];g.controlSpans=[]
  if(!hits?.length)return
  const first=hits[0].at
  const controlled=spans.reduce((s,r)=>s+Math.max(0,r.end-Math.max(first,r.start)),0)
  return {hits,controlled}
}
