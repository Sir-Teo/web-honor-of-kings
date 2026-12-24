import {disable} from './rewards.js'
import {controlDuration} from './boots.js'
import {markLaunch} from './control.js'
import {travel} from './nav.js'
import {dist} from './kits.js'
import {advanceTime} from './match-clock.js'

export const riverMoves={sweep:'Sweep',pulse:'Roar',slam:'Slam',gust:'Gust'}
// Derive every beat from the first one. Snap on-grid deadlines so an
// attack due at 242.566… cannot land a frame late after adding 1.8.
export const riverBeat=(zone,index)=>advanceTime(zone.first,3*index/zone.count)

// Warnings and bot dodges share geometry. The Falcon remains a lane
// objective and never occupies a river boss slot.
export const dangerSources=g=>g.falcon?.impact&&g.falcon.hp&&g.time<g.falcon.impact.at+.3?
  [...g.bosses,g.falcon]:g.bosses

// A sweep is the forward half of a disc. Use the same boundary for
// combat and bot path probes, including points directly behind the boss.
export function dangerGap(p,zone){
  const gap=dist(p,zone)-zone.radius
  if(zone.kind!=='sweep')return gap
  return Math.max(gap,(zone.x-p.x)*zone.face.x+(zone.y-p.y)*zone.face.y)
}

export function beginRiverAttack(g,b,enemy,kind){
  const t=g.time,storm=b===g.storm,overlord=b.buff==='overlord'
  const d=dist(b,enemy)
  if(d)b.face={x:(enemy.x-b.x)/d,y:(enemy.y-b.y)/d}
  const face={...b.face}
  b.spellAt=t
  b.monsterStrike=null
  let x=b.x,y=b.y,count=1,delay=1,radius
  if(kind==='sweep'){
    b.action='Spell1'
    b.busy=t+2
    b.next=b.busy
    radius=6
    delay=.6
  }else if(kind==='pulse'){
    b.action='Spell2'
    b.busy=t+4.5
    b.next=t+5.5
    radius=7.5
    count=b.dark?6:5
    delay=.5
  }else{
    b.charge=storm&&!b.charge
    b.action=overlord||b.charge?'Spell2':'Spell1'
    b.busy=t+(storm?2:1.6)
    b.next=t+3.5
    radius=storm?6:overlord?6.5:5
    if(storm){x=enemy.x;y=enemy.y}
    else{
      // Tyrant's pelvis moves 1.67 ground units ahead of its origin at
      // frame 44. The Overlord drives both hands farther into the river.
      const reach=overlord?3:1.67
      x+=reach*face.x;y+=reach*face.y
    }
  }
  g.cue(b,b.buff+(b.charge?'-charge':'-slam'))
  const first=advanceTime(t,delay)
  b.impact={kind,x,y,radius,face,first,at:first,count,index:0,hit:false}
}

function strike(g,b,zone,v){
  const slam=zone.kind==='slam'
  const multiplier=b===g.storm?1.8:b.buff==='overlord'?2:1
  const hp=v.hp
  const landed=g.monsterHit(b,v,multiplier*b.atk,riverMoves[zone.kind])
  const trial=g.practice?.pitTrial
  if(trial?.zone===zone&&v===g.player&&v.life===trial.life){
    if(landed)trial.hits++
    else trial.blocked++
    trial.loss+=Math.max(0,hp-v.hp)
  }
  if(!landed||!v.hp)return
  const t=g.time
  if(b.dark&&v.hero&&!(v.purifyUntil>t)){
    const key=slam?'pitWeakness':'pitSunder'
    v[key]=t+3
    v[key+'Source']=b.buff
  }
  if(!slam||v.indomitable>t)return
  disable(g,b,v,t+controlDuration(v,t))
  markLaunch(v,t,1)
  if(b.buff==='overlord')travel(v,zone.face,1.5)
}

function finishTrial(g,zone){
  const trial=g.practice?.pitTrial
  if(trial?.zone!==zone)return
  delete g.practice.pitTrial
  if(g.player.life!==trial.life||!g.player.hp)return
  const {stage,pit,hits,blocked,loss}=trial
  const dodged=zone.count-hits-blocked
  const summary=[riverMoves[zone.kind],dodged+'/'+zone.count+' dodged']
  if(blocked)summary.push(blocked+' blocked')
  if(hits)summary.push(loss?'−'+Math.round(loss)+' HP':'Shield hit')
  const label=summary.join(' · ')
  g.practice.lastPit={stage,pit,hits,blocked,dodged,loss,label}
  g.notice(label)
}

export function advanceRiverAttack(g,b){
  const zone=b.impact
  if(!zone||zone.hit)return
  // A slow frame can span several pulses. Base the clock on the cast
  // time and check current positions afresh for every scheduled hit.
  while(g.time>=zone.at){
    for(const v of g.units){
      if(!v.hp||v.team===b.team||!(v.hero||v.kind==='minion')||dangerGap(v,zone)>1e-8)continue
      strike(g,b,zone,v)
    }
    zone.last=zone.at
    if(++zone.index===zone.count){
      zone.hit=true
      finishTrial(g,zone)
      return
    }
    zone.at=riverBeat(zone,zone.index)
  }
}
