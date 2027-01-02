import {matchSecond} from './match-clock.js'
import {validBearing} from './damage-direction.js'
import {immunityNames,recapStart,shieldNames} from './recap.js'
import {validOrder} from './skill-order.js'
import {finishRecording} from './recording-session.js'
import {saveReplay} from './replay-store.js'
import {earned} from './proficiency.js'
import {difficulty} from './difficulty.js'
import {commonSkills,recommended} from './common.js'
import {arcana,count} from './arcana.js'
import {assigned} from './lanes.js'
import {keyGold,perfectGold,settleFights} from './teamfight.js'
import {sampleEconomy} from './economy.js'
import {savedFights} from './fight-stats.js'
import {heroes,matchTeams} from './heroes.js'
import {items,indexOf,exactWealth,validBuild} from './equipment.js'

const key='hok.history.v1'
export const limit=20
const catalog=new Map(heroes.map(hero=>[hero.id,hero]))
const recorded=new WeakSet()
const pending=[]
let gains={},lastSaved=[]

// Only store report data. Battle objects also reference the renderer, other
// units, delayed attacks and cyclic combat state.
export function snapshot(g,finished=Date.now()){
  if(g.winner===null)return null
  return {
    trend:g.trend.map(p=>p.slice()),
    difficulty:g.difficulty,finished,winner:g.winner,time:g.time,score:[...g.score],player:g.player.hero.id,
    towers:[0,1].map(team=>g.defenses.filter(d=>d.kind==='tower'&&d.team!==team&&!d.hp).length),
    heroes:g.heroes.map(u=>({
      hero:u.hero.id,lane:u.hero.lane,team:u.team,level:u.level,bag:u.bag.map(i=>items[i].id),
      inactiveRoam:u.inactiveRoam,
      botOrder:u===g.player?undefined:u.skillOrder?.slice(),
      buildLog:u.buildLog?.map(({at,action,item,gold,used,bag})=>
        [at,action,items[item].id,gold,used.map(i=>items[i].id),bag.map(i=>items[i].id)]),
      value:exactWealth(u),common:u.common,fixedSpell:u.fixedSpell,botBuild:u.botBuild?.slice(),ranks:u.ranks.slice(),arcana:u.arcana?.slice(),
      damageTo:Object.entries(u.damageTo).map(([id,split])=>[Number(id),...split]),
      fights:savedFights(u,g.time),
      kills:u.kills,deaths:u.deaths,assists:u.assists,
      damage:u.damage,taken:u.taken,healing:u.healing,structureDamage:u.structureDamage
    })),
    objectives:g.objectives.map(({time,team,name,lane,by,steal})=>({time,team,name,lane,by,steal})),
    combatLog:g.combatLog.map(e=>({
      at:e.at,team:e.team,by:e.by,killer:e.killer?.id,victim:e.victim.id,
      ...(e.aceTeam==null?{}:{aceTeam:e.aceTeam}),
      ...(e.payouts?{payouts:e.payouts}:{}),
      ...(e.teamAwards?{teamAwards:e.teamAwards}:{}),
      ...(e.recap?{recap:e.recap}:{}),title:e.title,assists:e.assists.map(h=>h.id)
    }))
  }
}

function check(valid){
  if(!valid)throw Error('Invalid match record')
}
function number(n){
  check(Number.isFinite(n)&&n>=0)
  return n
}
function label(s){
  check(typeof s==='string'&&s.length<=100)
  return s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
}
function hero(id){
  check(catalog.has(id))
  return catalog.get(id)
}
function team(n){
  check(n===0||n===1)
  return n
}
function pair(a){
  check(Array.isArray(a)&&a.length===2)
  return a.map(number)
}

function restoreRecap(r,end){
  let previous=recapStart(end)
  const hits=r.hits.map(h=>{
    const at=number(h.at)
    check(h.amount>0&&at>=previous&&at<=end&&['physical','magic','true'].includes(h.type))
    previous=at
    return {at,type:h.type,source:label(h.source),cause:label(h.cause),
      ...(validBearing(h.bearing)?{bearing:h.bearing}:{}),
      ...(h.critical===true?{critical:true}:{}),amount:number(h.amount),id:h.id==null?undefined:hero(h.id).id}
  })
  check(hits.length&&previous===end&&number(r.controlled)<=10.001)
  const recap={hits,controlled:r.controlled}
  if(r.protection==null)return recap
  previous=recapStart(end)
  check(Array.isArray(r.protection))
  recap.protection=r.protection.map(h=>{
    const at=number(h.at),result=h.result
    check(at>=previous&&at<=end&&typeof result==='string')
    previous=at
    const shield=result==='shield',save=result==='destiny'
    check(shield||save||Object.hasOwn(immunityNames,result))
    const entry={at,source:label(h.source),id:h.id==null?undefined:hero(h.id).id,cause:label(h.cause),result}
    if(shield||h.layers!=null){
      check((shield||save)&&h.layers&&typeof h.layers==='object'&&!Array.isArray(h.layers))
      const parts=Object.entries(h.layers)
      check(parts.length>0)
      entry.layers={}
      for(const [key,value] of parts){
        check(Object.hasOwn(shieldNames,key)&&number(value)>0)
        entry.layers[key]=value
      }
    }
    if(h.lost!=null){
      check((shield||save)&&number(h.lost)>0)
      entry.lost=h.lost
    }
    return entry
  })
  return recap
}

function restorePayouts(e){
  const ids=[e.killer,...e.assists]
  check(e.killer!=null&&Array.isArray(e.payouts)&&e.payouts.length===ids.length&&ids.length<=5)
  return e.payouts.map(({id,gold,xp,bonus,support,control=0,controlTargets},i)=>{
    check(id===ids[i]&&typeof support==='boolean')
    check(controlTargets===5?control===perfectGold:controlTargets==null&&(control===0||control===keyGold))
    check(Number.isInteger(gold)&&Number.isInteger(bonus)&&bonus>=0&&gold-control>bonus&&gold-control<=780)
    // Reports saved before XP tracking only have gold. The most a
    // solo kill can pay is 440 XP × 2 streak × 1.2 killer × 1.4 catch-up.
    if(xp!==undefined)check(number(xp)<=1478.4&&Number.isInteger(xp*10))
    return {id,gold,bonus,support,...(xp!==undefined?{xp}:{}),...(control?{control}:{}),...(controlTargets?{controlTargets}:{})}
  })
}

function restoreTeamAwards(e,heroes,end){
  check(e.killer!=null&&Array.isArray(e.teamAwards)&&e.teamAwards.length>0&&e.teamAwards.length<=5)
  const seen=new Set(),total={damage:0,taken:0}
  return e.teamAwards.map(({id,at,kind,gold,share})=>{
    check(heroes.some(u=>u.team===e.team&&u.hero.id===id))
    check(number(at)>=e.at&&at<=end&&at===e.teamAwards[0].at)
    if(kind==='initiation'){
      check(!seen.has(kind)&&share==null&&gold===keyGold)
      check(id===e.killer||e.assists.includes(id))
      seen.add(kind)
      return {id,at,kind,gold}
    }
    check((kind==='damage'||kind==='taken')&&!seen.has(kind+id))
    check(Number.isInteger(share)&&share>=50&&(total[kind]+=share)<=100)
    check(gold===(share>=90?perfectGold:keyGold))
    seen.add(kind+id)
    return {id,at,kind,gold,share}
  })
}

// Reports saved before individual hero details are still readable. Do not
// substitute today's defaults for unknown spells, ranks or Arcana.
function details(h,end){
  const info={}
  if(h.fights)info.fights=savedFights(h,end)
  if(h.buildLog!=null){
    let previous=0
    const itemIndex=id=>{
      const i=indexOf(id)
      check(i>=0)
      return i
    }
    const slots=list=>{
      check(Array.isArray(list)&&list.length<=6)
      return list.map(itemIndex)
    }
    check(Array.isArray(h.buildLog))
    info.buildLog=h.buildLog.map(row=>{
      check(Array.isArray(row)&&row.length===6)
      const [at,action,id,gold,used,bag]=row
      check(Number.isInteger(at)&&at>=previous&&at<=matchSecond(end))
      check(['buy','upgrade','swap','sell','convert'].includes(action)&&Number.isSafeInteger(gold))
      previous=at
      return {at,action,item:itemIndex(id),gold,used:slots(used),bag:slots(bag)}
    })
  }
  if(validOrder(h.botOrder))info.botOrder=h.botOrder.slice()
  if(validBuild(h.botBuild))info.botBuild=h.botBuild.slice()
  if(h.fixedSpell===true)info.fixedSpell=true
  if(typeof h.common==='string'&&Object.hasOwn(commonSkills,h.common))info.common=h.common
  if(Array.isArray(h.ranks)&&h.ranks.length===3&&h.ranks.every((n,i)=>
    Number.isInteger(n)&&n>=0&&n<=(i===2?3:6)))info.ranks=h.ranks.slice()
  if(Array.isArray(h.arcana)&&h.arcana.length===arcana.length&&
    h.arcana.every(n=>Number.isInteger(n)&&n>=0&&n<=10)&&
    [0,1,2].every(i=>count(h.arcana,i)===10))info.arcana=h.arcana.slice()
  if(h.damageTo!=null){
    check(Array.isArray(h.damageTo)&&h.damageTo.length<=5)
    info.damageTo={}
    for(const row of h.damageTo){
      check(Array.isArray(row)&&row.length===4&&catalog.has(row[0])&&!Object.hasOwn(info.damageTo,row[0]))
      info.damageTo[row[0]]=row.slice(1).map(number)
    }
  }
  return info
}

export function restoreReport(record){
  const {finished,winner,time,score,towers}=record
  check(number(finished)<=8640000000000000)
  check(record.heroes.length===10)
  const heroes=record.heroes.map(h=>{
    check(h.bag.length<=6)
    const bag=h.bag.map(id=>indexOf(id)).filter(i=>i>=0)
    const jungle=bag.map(i=>items[i].jungle).find(Boolean)
    const inactiveRoam=bag.map(i=>items[i].roam).find(r=>r&&r.id===h.inactiveRoam)?.id
    return {...details(h,time),jungle,inactiveRoam,hero:assigned(hero(h.hero),h.lane),team:team(h.team),bag,level:number(h.level),value:number(h.value),
      kills:number(h.kills),deaths:number(h.deaths),assists:number(h.assists),
      damage:number(h.damage),taken:number(h.taken),healing:number(h.healing??0),structureDamage:number(h.structureDamage)}
  })
  const player=heroes.find(u=>u.hero.id===record.player)
  check(player?.team===0&&heroes.filter(h=>!h.team).length===5)
  const objectives=record.objectives.map(o=>({
    team:team(o.team),time:number(o.time),name:label(o.name),by:label(o.by),
    ...(o.steal==null?{}:{steal:number(o.steal)}),
    lane:[0,1,2].includes(o.lane)?o.lane:null
  }))
  const combatLog=record.combatLog.map(e=>({
    team:e.team===2?2:team(e.team),at:number(e.at),title:label(e.title),by:label(e.by),
    ...(e.aceTeam==null?{}:{aceTeam:team(e.aceTeam)}),
    ...(e.payouts?{payouts:restorePayouts(e)}:{}),
    ...(e.teamAwards?{teamAwards:restoreTeamAwards(e,heroes,time)}:{}),
    ...(e.recap?{recap:restoreRecap(e.recap,e.at)}:{}),
    killer:e.killer==null?null:hero(e.killer),victim:hero(e.victim),assists:e.assists.map(hero)
  }))
  const trend=(record.trend||[]).map(p=>{
    check(Array.isArray(p)&&(p.length===3||p.length===5)&&p[0]<=time)
    return p.map(number)
  })
  return {difficulty:difficulty(record.difficulty),trend,finished,winner:team(winner),time:number(time),score:pair(score),towers:pair(towers),
    ...(typeof record.replayKey==='string'?{replayKey:record.replayKey}:{}),
    player,heroes,objectives,combatLog,proficiency:validTotal(record.totals?.[record.player])}
}

// The draft takes the first available hero in each lane, allies first.
// Keep the whole bench available for edits, including the original player
// if they switch heroes. Never put the player's lane override in the pool.
export function draftFromReport(report){
  const assignment=report.player.hero
  const pick=catalog.get(assignment.id)
  const bots=report.heroes.filter(u=>u!==report.player)
  const selected=bots.map(u=>catalog.get(u.hero.id))
  if(!pick||new Set([pick,...selected]).size!==10||selected.includes(undefined))return null
  const priority=selected.map((h,i)=>assigned(h,bots[i].hero.lane))
  // A swapped bot might have moved to the bench before the match. Restore
  // the catalog's lane counts so changing the player still leaves two teams.
  const available=heroes.map(h=>h.lane)
  for(const h of priority){
    const index=available.indexOf(h.lane)
    if(index<0)return null
    available.splice(index,1)
  }
  const bench=heroes.filter(h=>!selected.includes(h))
  const extras=[]
  for(const h of bench){
    const index=available.indexOf(h.lane)
    if(index<0)extras.push(h)
    else available.splice(index,1)
  }
  const pool=[...priority,...bench.map(h=>extras.includes(h)?assigned(h,available.shift()):h)]
  // Older reports can lack lane information. Offer the shortcut only when
  // the draft reproduces both teams, including spawn order and assignments.
  const teams=matchTeams(assignment,pool)
  if(!report.heroes.every(({hero,team},i)=>{
    const slot=teams[team][i%5]
    return team===Math.floor(i/5)&&slot?.id===hero.id&&slot.lane===hero.lane
  }))return null
  const botSpells=Object.fromEntries(bots.filter(u=>u.common&&(u.fixedSpell||u.common!==recommended(u.hero))).map(u=>[u.hero.id,u.common]))
  const botArcana=Object.fromEntries(bots.filter(u=>u.arcana).map(u=>[u.hero.id,u.arcana.slice()]))
  const builds=Object.fromEntries(bots.filter(u=>u.botBuild).map(u=>[u.hero.id,u.botBuild.slice()]))
  const orders=Object.fromEntries(bots.filter(u=>u.botOrder).map(u=>[u.hero.id,u.botOrder.slice()]))
  return {pick,assignment,pool,botSpells,botLoadouts:{arcana:botArcana,builds,orders},difficulty:report.difficulty}
}

function stored(){
  // A failed read is different from an empty history. Never write a
  // replacement until we know which reports and points are on disk.
  let raw
  try{raw=localStorage.getItem(key)}catch{return null}
  try{
    const data=JSON.parse(raw||'[]')
    lastSaved=Array.isArray(data)?data.slice(0,limit):[]
  }catch{lastSaved=[]}
  return lastSaved
}
function read(saved=stored()??lastSaved){
  if(!pending.length)return saved
  // A damaged row must not block a newer report from another tab or
  // evict a readable game. Retain unknown formats unchanged if space allows.
  const hidden=[],oldest=pending.at(-1).finished
  if(saved.length+pending.length>limit||saved.some(r=>!Number.isFinite(r?.finished)||r.finished>oldest)){
    saved=saved.filter(entry=>{
      try{restoreReport(entry);return true}catch{hidden.push(entry);return false}
    })
  }
  // Add this tab's unsaved progress, even if older reports aged out.
  // Walk backwards in finish order to rebuild only the checkpoints
  // affected by a game saved in another tab while writes were blocked.
  const totals=heroTotals(saved),reports=[]
  for(const [id,points] of Object.entries(gains))totals[id]=(totals[id]||0)+points
  let i=0,j=0
  while(i<pending.length&&reports.length<limit){
    const record=saved[j]?.finished>pending[i].finished?saved[j++]:pending[i++]
    reports.push({...record,totals:{...totals}})
    totals[record.player]-=earned(record.winner)
    if(!totals[record.player])delete totals[record.player]
  }
  return reports.concat(saved.slice(j),hidden).slice(0,limit)
}
export function recent(){
  const reports=[]
  for(const entry of read()){
    try{reports.push(restoreReport(entry))}catch{/* Skip a damaged entry without losing the others. */}
  }
  return reports
}
export const sessionOnly=()=>pending.length>0
function validTotal(value){
  return Number.isSafeInteger(value)&&value>0?value:undefined
}

// Checkpoints are cumulative per hero. A damaged or missing total for
// one hero must not discard their earlier points or count others twice.
export function heroTotals(entries=read()){
  const totals={},pendingIds=new Set(catalog.keys())
  for(const entry of entries){
    const saved=entry?.totals
    const checkpoint=saved&&typeof saved==='object'&&!Array.isArray(saved)
    // Avoid rebuilding older reports that cannot add any more points.
    if(!pendingIds.has(entry?.player)&&
      (!checkpoint||!Object.keys(saved).some(id=>pendingIds.has(Number(id)))))continue
    let report
    try{report=restoreReport(entry)}catch{continue}
    if(checkpoint){
      for(const id of pendingIds){
        const points=validTotal(saved[id])
        if(!points)continue
        totals[id]=(totals[id]||0)+points
        pendingIds.delete(id)
      }
    }
    const id=report.player.hero.id
    if(pendingIds.has(id))totals[id]=(totals[id]||0)+earned(report.winner)
    if(!pendingIds.size)break
  }
  return totals
}

export function recordMatch(g){
  if(g.practice||g.winner===null||recorded.has(g))return
  recorded.add(g)
  settleFights(g)
  sampleEconomy(g)
  const record=snapshot(g),id=record.player
  const track=finishRecording(g)
  // Results can render immediately. A caller that will reload the page
  // can wait for the exclusive replay write before reopening the database.
  let writing
  if(track){
    record.replayKey=g.replayKey=record.finished+'-'+Math.random().toString(36).slice(2)
    writing=saveReplay(g.replayKey,track,limit)
  }
  gains[id]=(gains[id]||0)+earned(g.winner)
  pending.unshift(record)
  if(pending.length>limit)pending.pop()
  const saved=stored(),records=read(saved??lastSaved)
  g.proficiency=records[0].totals[id]
  if(!saved)return writing
  try{
    localStorage.setItem(key,JSON.stringify(records))
    lastSaved=records
    gains={}
    pending.length=0
  }catch{/* Retry pending reports at the next finish. */}
  return writing
}
