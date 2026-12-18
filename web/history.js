import {commonSkills} from './common.js'
import {arcana,count} from './arcana.js'
import {assigned} from './lanes.js'
import {sampleEconomy} from './economy.js'
import {heroes} from './heroes.js'
import {items,indexOf,wealth} from './equipment.js'

const key='hok.history.v1'
export const limit=20
const catalog=new Map(heroes.map(hero=>[hero.id,hero]))
const recorded=new WeakSet()
let temporary

// Only store report data. Battle objects also reference the renderer, other
// units, delayed attacks and cyclic combat state.
export function snapshot(g,finished=Date.now()){
  if(g.winner===null)return null
  return {
    trend:g.trend.map(p=>p.slice()),
    finished,winner:g.winner,time:g.time,score:[...g.score],player:g.player.hero.id,
    towers:[0,1].map(team=>g.defenses.filter(d=>d.kind==='tower'&&d.team!==team&&!d.hp).length),
    heroes:g.heroes.map(u=>({
      hero:u.hero.id,lane:u.hero.lane,team:u.team,level:u.level,bag:u.bag.map(i=>items[i].id),
      value:wealth(u),common:u.common,ranks:u.ranks.slice(),arcana:u.arcana?.slice(),
      damageTo:Object.entries(u.damageTo).map(([id,split])=>[Number(id),...split]),
      kills:u.kills,deaths:u.deaths,assists:u.assists,
      damage:u.damage,taken:u.taken,healing:u.healing,structureDamage:u.structureDamage
    })),
    objectives:g.objectives.map(({time,team,name,lane,by})=>({time,team,name,lane,by})),
    combatLog:g.combatLog.map(e=>({
      at:e.at,team:e.team,by:e.by,killer:e.killer?.id,victim:e.victim.id,
      ...(e.payouts?{payouts:e.payouts}:{}),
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
  let previous=Math.max(0,end-10)
  const hits=r.hits.map(h=>{
    const at=number(h.at)
    check(at>=previous&&at<=end&&['physical','magic','true'].includes(h.type))
    previous=at
    return {at,type:h.type,source:label(h.source),cause:label(h.cause),
      amount:number(h.amount),id:h.id==null?undefined:hero(h.id).id}
  })
  check(hits.length&&previous===end&&number(r.controlled)<=10.001)
  return {hits,controlled:r.controlled}
}

function restorePayouts(e){
  const ids=[e.killer,...e.assists]
  check(e.killer!=null&&Array.isArray(e.payouts)&&e.payouts.length===ids.length&&ids.length<=5)
  return e.payouts.map(({id,gold,bonus,support},i)=>{
    check(id===ids[i]&&typeof support==='boolean')
    check(Number.isInteger(gold)&&Number.isInteger(bonus)&&bonus>=0&&gold>bonus&&gold<=780)
    return {id,gold,bonus,support}
  })
}

// Reports saved before individual hero details are still readable. Do not
// substitute today's defaults for unknown spells, ranks or Arcana.
function details(h){
  const info={}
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
    return {...details(h),hero:assigned(hero(h.hero),h.lane),team:team(h.team),bag,level:number(h.level),value:number(h.value),
      kills:number(h.kills),deaths:number(h.deaths),assists:number(h.assists),
      damage:number(h.damage),taken:number(h.taken),healing:number(h.healing??0),structureDamage:number(h.structureDamage)}
  })
  const player=heroes.find(u=>u.hero.id===record.player)
  check(player?.team===0&&heroes.filter(h=>!h.team).length===5)
  const objectives=record.objectives.map(o=>({
    team:team(o.team),time:number(o.time),name:label(o.name),by:label(o.by),
    lane:[0,1,2].includes(o.lane)?o.lane:null
  }))
  const combatLog=record.combatLog.map(e=>({
    team:e.team===2?2:team(e.team),at:number(e.at),title:label(e.title),by:label(e.by),
    ...(e.payouts?{payouts:restorePayouts(e)}:{}),
    ...(e.recap?{recap:restoreRecap(e.recap,e.at)}:{}),
    killer:e.killer==null?null:hero(e.killer),victim:hero(e.victim),assists:e.assists.map(hero)
  }))
  const trend=(record.trend||[]).map(p=>{
    check(Array.isArray(p)&&p.length===3&&p[0]<=time)
    return p.map(number)
  })
  return {trend,finished,winner:team(winner),time:number(time),score:pair(score),towers:pair(towers),
    player,heroes,objectives,combatLog}
}

function read(){
  if(temporary)return temporary
  try{
    const data=JSON.parse(localStorage.getItem(key)||'[]')
    return Array.isArray(data)?data.slice(0,limit):[]
  }catch{return []}
}
export function recent(){
  const reports=[]
  for(const entry of read()){
    try{reports.push(restoreReport(entry))}catch{/* Skip a damaged entry without losing the others. */}
  }
  return reports
}
export const sessionOnly=()=>!!temporary
export function recordMatch(g){
  if(g.winner===null||recorded.has(g))return
  recorded.add(g)
  sampleEconomy(g)
  const records=[snapshot(g),...read()].slice(0,limit)
  try{
    localStorage.setItem(key,JSON.stringify(records))
    temporary=null
  }catch{temporary=records}
}
