import {refreshGear,items,replaceRoamer} from './equipment.js'
import {heroes} from './heroes.js'
import {iceShield} from './zhaojun.js'
import {maxLevel,autoSkills,skillDeadline} from './skill-order.js'
import {canTeleport,commonSkills} from './common.js'
import {nearGround} from './nav.js'
import {teleportTo,cancelPortal,cancelTeleport} from './portal.js'
import {endRecall} from './wukong.js'
import {nextPit,spawnRiverBoss,bossName} from './river.js'
import {phaseOf} from './river-clock.js'
import {beginRiverAttack} from './river-attacks.js'
import {dist} from './kits.js'
import {awakenCamp} from './jungle.js'
import {tickCombo,refreshHeroSkills} from './skill-combos.js'

// Keep the actual fountain for Recall. After a defeat the opponent needs
// to be reachable again even if AI and minion waves are both turned off.
export function practiceSpawn(u){
  const offset=u.team?2:-2
  Object.assign(u,{lane:1,step:4,joinedWave:true,x:50+offset,y:50-offset,route:null})
}

export function beginPractice(g){
  g.practice={ai:false,guard:new Set(),unlimited:new Set(),combo:null,previous:null}
  // Retain the initial combat state. The renderer and pack members keep
  // references to the same actors even when a drill is restarted.
  g.practice.camps=new Map(g.camps.map(c=>[c,{...c}]))
  g.wave=Infinity
  for(const u of g.heroes){
    practiceSpawn(u)
    trainTo(g,u,4)
  }
  g.notice('Practice · Mid Lane')
}

function trainTo(g,u,level){
  const next=Math.min(level,maxLevel)
  u.points+=next-u.level
  u.level=next
  if(g.time&&u.hp)u.levelAt=g.time
  u.xp=0
  refreshGear(u)
  g.autoUpgrade(u)
}

function refreshSkills(u){
  refreshHeroSkills(u)
  u.commonReady=u.recoveryReady=0
}

// Keep the same match and opponent. Replace the actor so callbacks and
// targeted attacks on the former hero cannot act on the new one.
export function changePracticeHero(g,hero,common){
  const old=g.player,mode=g.practice
  if(!mode||g.winner!==null||!heroes.includes(hero)||old.hero.id===hero.id||
    !Object.hasOwn(commonSkills,common))return false
  const p=g.makeHero(hero,0,0)
  practiceSpawn(p)
  if(old.hp)Object.assign(p,{x:old.x,y:old.y,face:{...old.face}})
  for(const key of ['level','xp','kills','deaths','assists','damage','damageTo','taken','healing','structureDamage','fights'])
    p[key]=old[key]
  p.common=common
  p.life=old.life+1
  p.spawnedAt=g.time
  p.gold=old.gold+old.bag.reduce((sum,i)=>sum+items[i].price,0)
  replaceRoamer(old,p)
  p.points=p.level-1
  p.autoAt=skillDeadline(g.time)
  refreshGear(p)
  p.hp=p.max
  if(hero.id===152)iceShield(p)
  cancelPortal(g,old)
  cancelTeleport(old)
  old.hp=0
  old.life++
  old.retired=true
  old.onPurchase=null
  for(const key of ['guard','unlimited'])if(mode[key].delete(old))mode[key].add(p)
  if(g.judgments.length)g.warnings=g.warnings.filter(w=>!g.judgments.some(p=>p.u===old&&p.warning===w))
  for(const key of ['queue','shots','notes','noteTails','fireballs','cinders','daggers','dajiShots','feathers',
    'timeShots','timeFields','judgments','sunArrows','oakBolts','bombs','strafes','rockets','airships','scouts']){
    g[key]=g[key].filter(a=>a.u!==old&&a.shot?.u!==old)
  }
  g.units[g.units.indexOf(old)]=g.heroes[0]=g.player=p
  mode.drill=null
  g.input={move:{x:0,y:0},attack:false,aim:null}
  g.lastRecap=null
  if(autoSkills(g.settings,p.hero.id))g.autoUpgrade(p)
  g.notice(hero.name+' · Level '+p.level)
  return true
}

export function refreshPractice(g){
  tickCombo(g)
  // Only remove cooldowns. Movement locks and active channels still run.
  for(const u of g.practice.unlimited)if(u.hp)refreshSkills(u)
}

export function practiceCommand(g,u,command){
  const mode=g.practice
  if(!mode||g.winner!==null||!g.heroes.includes(u))return false
  switch(command){
    case 'resetDamage':mode.combo=mode.previous=null;break
    case 'level':trainTo(g,u,u.level+1);break
    case 'max':trainTo(g,u,maxLevel);break
    case 'gold':u.gold+=10000;break
    case 'restore':
      if(!u.hp)g.respawn(u)
      u.hp=u.max
      refreshSkills(u)
      break
    case 'guard':
    case 'unlimited':{
      const set=mode[command]
      if(set.has(u))set.delete(u)
      else set.add(u)
      if(set===mode.unlimited&&set.has(u))refreshSkills(u)
      break
    }
    case 'ai':
      mode.ai=!mode.ai
      if(!mode.ai){
        const enemy=g.heroes[1]
        if(enemy.recall)endRecall(enemy)
        enemy.route=null
        enemy.moving=false
      }
      break
    case 'waves':g.wave=Number.isFinite(g.wave)?Infinity:g.time;break
    default:return false
  }
  return true
}

export const targetVisionSeconds=30
export function practiceTeleport(g,x,y,u=g.player,scout=false){
  if(!g.practice||!g.heroes.includes(u)||!canTeleport(g,u))return false
  const dest=nearGround(x,y,3)
  if(!dest)return false
  endRecall(u)
  if(u===g.player)g.input.order=g.input.bufferedAttack=null
  else{
    // A fixed patch of sight lets the player practice long shots. Moving
    // the opponent again replaces only this scout, never a skill's vision.
    const mode=g.practice
    if(mode.zone)g.scouts=g.scouts.filter(z=>z!==mode.zone)
    mode.zone=null
    if(scout){
      mode.zone={...dest,team:g.player.team,range:8,until:g.time+targetVisionSeconds}
      g.scouts.push(mode.zone)
    }
  }
  u.moving=false
  teleportTo(g,u,dest)
  return true
}

// A drill resets only the chosen pit. Do not advance lane waves, the other
// pit, or a phase transition to make the selected boss available.
export function drillLock(g,b){
  if(!g.practice||!g.bosses.includes(b))return 'Practice only'
  if(!canTeleport(g,g.player))return g.player.hp?'Finish your current action first':'Revive first'
  if(b===g.storm)return b.hp?'':'Wait for Tempest Dragon to spawn'
  if((!b.hp&&!nextPit(g,b))||g.time+5>=phaseOf(b).until)return 'Wait for the next river phase'
  return ''
}

export function practiceCamp(g,c){
  if(!g.practice?.camps.has(c)||c.wild?.small)return false
  const {spawn,homeFace}=c
  if(!practiceTeleport(g,spawn.x+3.9*homeFace.x,spawn.y+3.9*homeFace.y))return false
  const members=c.wild?.pack??[c]
  // The hero keeps the same life on teleport. Remove projectiles that
  // would otherwise track the player from the previous attempt.
  g.shots=g.shots.filter(s=>!members.includes(s.u)&&!members.includes(s.v))
  for(const member of members){
    const initial=g.practice.camps.get(member),life=member.life+1
    for(const key of Object.keys(member))if(!Object.hasOwn(initial,key))delete member[key]
    Object.assign(member,initial,{life,deadUntil:g.time})
    if(member.wild)delete member.wild.observedClear
    awakenCamp(member,g.time)
  }
  g.player.face={x:-homeFace.x,y:-homeFace.y}
  g.lockTarget(null)
  return true
}

export function practiceBoss(g,b,kind){
  if(drillLock(g,b))return false
  if(kind!=='slam'&&(b===g.storm||kind!==(b.buff==='overlord'?'sweep':'pulse')))return false
  // Face the open river so the same outward movement evades either pit.
  const side=b.spawn.x<50?-1:1
  if(!practiceTeleport(g,b.spawn.x+5.5*side,b.spawn.y))return false
  b.life++
  if(b!==g.storm){
    b.dark=nextPit(g,b)?.dark??b.dark
    spawnRiverBoss(b)
  }else Object.assign(b,{hp:b.max,aggro:null,impact:null,monsterStrike:null,busy:0,action:'Idle',attackAt:null,burn:null,slam:0})
  Object.assign(b,{face:{x:side,y:0},next:g.time+1,deadUntil:g.time})
  // Let the normal combat system take over if the player attacks. A
  // passive player gets just one move, even after a failed dodge.
  const p=g.player,life=p.life
  g.later(b,1,()=>{
    if(b.hp&&p.hp&&p.life===life&&dist(b,p)<=b.range)beginRiverAttack(g,b,p,kind)
  })
  g.notice(bossName(b)+' · '+(kind==='slam'?'Slam':kind==='pulse'?'Roar':'Sweep'))
  return true
}

export const comboGap=5

// Only measure HP removed by the player from the chosen practice opponent.
// Record the last hit time so waiting to open the panel never lowers DPS.
export function recordPracticeHit(g,attacker,target,hit,type){
  if(attacker!==g.player||target!==g.heroes[1]||hit<=0)return
  const mode=g.practice,t=g.time
  let c=mode.combo
  if(!c||t-c.end>=comboGap||c.life!==target.life||c.sourceLife!==attacker.life){
    mode.previous=c
    c=mode.combo={start:t,hero:attacker.hero.name,life:target.life,sourceLife:attacker.life,total:0,hits:0,split:[0,0,0]}
  }
  c.end=t
  c.hits++
  c.total+=hit
  c.split[type]+=hit
}

export const comboDps=c=>Math.round(c.total/Math.max(1,c.end-c.start))
