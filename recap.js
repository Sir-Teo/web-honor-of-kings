import {passives} from './passives.js'
import {bossName} from './river.js'

const windowSeconds=10

export function attacker(u){
  if(u.hero)return u.hero.name
  if(u.boss)return bossName(u)
  if(u.wild)return u.wild.name
  if(u.buff)return 'Golem'
  if(u.vanguard)return 'Vanguard'
  if(u.kind==='minion'&&u.siege)return 'Siege minion'
  return {tower:'Tower',base:'Crystal',fountain:'Fountain',minion:'Minions'}[u.kind]||'Monster'
}

// Display the skill that empowered a swing while preserving basic attack
// equipment rules. Use the launch state even if the buff has since expired.
export function shotLabel(shot){
  const hero=shot?.u.hero
  if(!hero)return
  if(shot.valiant||shot.volley||shot.empowered&&hero.id===129)return hero.skills[0][0]
  if(shot.empowered&&hero.id===193)return hero.skills[1][0]
  if(shot.dryad||shot.ice||shot.bow&&shot.enhanced||shot.empowered&&hero.id===167)return passives[hero.id][0]
}

export function incoming(g,u,amount,type,cause,critical){
  const hits=g.incoming??=[]
  while(hits.length&&hits[0].at<g.time-windowSeconds)hits.shift()
  hits.push({at:g.time,source:attacker(u),id:u.hero?.id,amount,type,cause,...(critical?{critical:true}:{})})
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
