import {jungleArea} from './jungle-guard.js'
import {lanes,nearbyLane} from './shadow.js'
import {brush} from './vision.js'
import {dist} from './kits.js'
import {advanceTime} from './match-clock.js'
import {locationReport,signalCooling} from './signals.js'

// The quick-message controls come from Button_AutoMsg. These timing and
// proximity choices are local to the browser. Wait out brief sight flicker.
const seenFor=.6,lostFor=.5,insideFor=.4,offerTime=4,repeatDelay=15
const labels={missing:'Missing',brush:'Brush',invade:'Invader'}

function offer(g,u,icon,text){
  return {scouting:true,target:u,life:u.life,observer:g.player.life,icon,
    label:labels[icon],text,at:g.time,until:advanceTime(g.time,offerTime)}
}

function vanished(g,u,last){
  if(brush(last))return offer(g,u,'brush',u.hero.name+' last seen in brush')
  // The lanes meet at the crystals. Don't announce a departure from
  // a particular lane when the last sighting was inside either base.
  if(dist(last,lanes[1][0])<13||dist(last,lanes[1][8])<13)return
  const lane=nearbyLane(last,4.5)
  if(lane)return offer(g,u,'missing',u.hero.name+' missing from '+lane+' Lane')
}

// Called just after observeMovement. Its immutable samples already use
// shared team vision. Never inspect the new position of a hidden enemy.
export function observeScouting(g){
  const p=g.player,t=g.time
  if(g.practice||g.replay||g.winner!==null||!p.hp){
    g.scoutReports?.clear()
    return
  }
  const reports=g.scoutReports??=new Map()
  for(const u of g.heroes){
    if(u.team===p.team)continue
    let state=reports.get(u)
    if(state&&(!u.hp||state.life!==u.life||state.observer!==p.life)){
      reports.delete(u)
      state=null
    }
    const point=u.observed
    if(!u.hp)continue
    if(!point){
      if(!state?.last)continue
      if(state.area){
        state.area=null
        state.offer=null
      }
      if(t<state.last.at+lostFor-1e-8)continue
      const last=state.last
      state.last=null
      if(state.local&&t>=state.missingReady&&last.at-last.since>=seenFor-1e-8){
        const hint=vanished(g,u,last)
        if(hint){
          hint.point={x:last.x,y:last.y}
          state.offer=hint
          state.missingReady=t+repeatDelay
        }
      }
      continue
    }
    if(!state){
      state={life:u.life,observer:p.life,missingReady:0,invadeReady:0}
      reports.set(u,state)
    }
    state.last=point
    state.local=dist(p,point)<=14
    // A visible intruder in either allied jungle is relevant even if a
    // teammate or minion is the only observer on that side of the map.
    const area=jungleArea(p.team,point)
    if(area!==state.area||state.offer&&state.offer.icon!=='invade'){
      state.offer=null
      state.area=area
      state.entered=t
      state.announced=false
    }
    if(area&&!state.announced&&t>=state.entered+insideFor-1e-8){
      state.announced=true
      if(t>=state.invadeReady){
        state.offer=offer(g,u,'invade',u.hero.name+' in our '+area+' jungle')
        state.invadeReady=t+repeatDelay
      }
    }
  }
}

function available(g){
  return g.scoutReports&&!g.practice&&!g.replay&&g.winner===null&&g.player.hp>0&&
    !(g.shareReady>g.time)&&!signalCooling(g)
}

function valid(g,hint){
  if(!hint||hint.until<=g.time||hint.observer!==g.player.life)return false
  const u=hint.target,state=g.scoutReports.get(u)
  if(state?.offer!==hint||!u.hp||u.life!==hint.life)return false
  const hidden=g.concealed(u,g.player.team)
  if(hint.icon!=='invade')return hidden
  return !hidden&&jungleArea(g.player.team,u)===state.area
}

export function recentScout(g){
  if(!available(g))return
  let best
  for(const {offer:hint} of g.scoutReports.values()){
    if(valid(g,hint)&&(!best||hint.at>best.at))best=hint
  }
  return best
}

export function reportScout(g,hint){
  if(!available(g)||!valid(g,hint))return false
  const state=g.scoutReports.get(hint.target)
  const type=hint.icon==='missing'?'missing':'caution'
  if(!locationReport(g,type,hint.point??state.last,hint.text,hint.icon))return false
  state.offer=null
  g.shareReady=advanceTime(g.time,1)
  return true
}
