import {refreshGear} from './equipment.js'
import {maxLevel} from './skill-order.js'
import {canTeleport} from './common.js'
import {nearGround} from './nav.js'
import {teleportTo} from './portal.js'
import {endRecall} from './wukong.js'

// Keep the actual fountain for Recall. After a defeat the opponent needs
// to be reachable again even if AI and minion waves are both turned off.
export function practiceSpawn(u){
  const offset=u.team?2:-2
  Object.assign(u,{lane:1,step:4,joinedWave:true,x:50+offset,y:50-offset,route:null})
}

export function beginPractice(g){
  g.practice={ai:false,guard:new Set(),unlimited:new Set()}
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
  if(g.time)u.levelAt=g.time
  u.xp=0
  refreshGear(u)
  g.autoUpgrade(u)
}

function refreshSkills(u){
  u.cd.fill(0)
  u.commonReady=u.recoveryReady=0
  if(u.hero.id===153)u.shadowReady=0
  u.mana=u.maxMana
}

export function refreshPractice(g){
  // Only remove cooldowns. Movement locks and active channels still run.
  for(const u of g.practice.unlimited)if(u.hp)refreshSkills(u)
}

export function practiceCommand(g,u,command){
  const mode=g.practice
  if(!mode||g.winner!==null||!g.heroes.includes(u))return false
  switch(command){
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

export function practiceTeleport(g,x,y){
  const u=g.player
  if(!g.practice||!canTeleport(g,u))return false
  const dest=nearGround(x,y,3)
  if(!dest)return false
  endRecall(u)
  g.input.order=g.input.bufferedAttack=null
  u.moving=false
  teleportTo(g,u,dest)
  return true
}
