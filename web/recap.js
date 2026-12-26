import {hitBearing} from './damage-direction.js'
import {passives} from './passives.js'
import {bossName} from './river.js'

const windowSeconds=10

// Two ticks exactly ten seconds apart can subtract to slightly more.
// Share the inclusive lower bound with history, keeping hit order strict.
export const recapStart=end=>Math.max(0,end-windowSeconds-1e-8)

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

export const shieldNames={
  veil:'Mist Veil',storm:'Tempest Dragon',rescue:'Rescue',light:'Firstlight',
  fury:'Blood Fury',ice:'Ice Armor',mana:'Mana Shield',spin:'Hurricane Hammer',shield:'Hero shield'
}
export const immunityNames={
  moon:'Moonguard',winds:'Protecting Winds',curtain:'Dark Curtain',shroud:'Shroud',immune:'Immunity'
}

export function protectionReason(u,t){
  if(u.moonUntil>t)return 'moon'
  if(u.curtainUntil>t)return 'curtain'
  if(u.invulnerable>t)return u.hero.id===167?'shroud':'immune'
  return u.winds>t?'winds':'immune'
}

// Count contacts stopped before mitigation, never their raw damage.
// Shield debits are exact, after mitigation and before the lethal save.
// A partial hit has one entry here and still contributes only HP lost to
// the main timeline. Nothing in the log keeps a live unit reference.
export function protectedHit(g,u,cause,result=protectionReason(g.player,g.time),layers,lost=0){
  const log=g.protectionLog??=[]
  while(log.length&&log[0].at<recapStart(g.time))log.shift()
  log.push({at:g.time,source:attacker(u),id:u.hero?.id,cause,result,
    ...(layers?{layers}:{}),...(lost?{lost}:{})})
}

export function incoming(g,u,amount,type,cause,critical){
  const hits=g.incoming??=[]
  while(hits.length&&hits[0].at<recapStart(g.time))hits.shift()
  const bearing=hitBearing(g,u)
  hits.push({at:g.time,source:attacker(u),id:u.hero?.id,amount,type,cause,
    ...(bearing==null?{}:{bearing}),...(critical?{critical:true}:{})})
}

// Sample the union of disabling effects before the clock advances, so
// cleansing, early death and overlapping effects don't inflate the timer.
export function sampleControl(g,dt){
  const p=g.player,t=g.time
  const end=Math.min(t+dt,Math.max(p.stun,p.silence))
  if(!p.hp||end<=t)return
  const spans=g.controlSpans??=[]
  while(spans.length&&spans[0].end<recapStart(t))spans.shift()
  const last=spans.at(-1)
  if(last?.end===t)last.end=end
  else spans.push({start:t,end})
}

export const firstContact=(hits,protection)=>Math.min(hits[0].at,protection?.[0]?.at??Infinity)

export function finishRecap(g){
  const hits=g.incoming,spans=g.controlSpans||[]
  const start=recapStart(g.time)
  const protection=g.protectionLog?.filter(h=>h.at>=start)
  g.incoming=[];g.controlSpans=[];g.protectionLog=[]
  if(!hits?.length)return
  const first=firstContact(hits,protection)
  const controlled=spans.reduce((s,r)=>s+Math.max(0,r.end-Math.max(first,r.start)),0)
  return {hits,controlled,...(protection?.length?{protection}:{})}
}
