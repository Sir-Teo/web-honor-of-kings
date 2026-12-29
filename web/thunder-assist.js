import {orderedStrikePoint} from './strike-motion.js'
import {thunderStop} from './dash.js'
import {coversStrike} from './strike-shapes.js'
import {devaraActions} from './assets/devara-actions.js'
import {thunderBox,thunderContact,thunderFrames} from './devara.js'
import {strikePath} from './gao.js'
import {advanceTime,tickRate} from './match-clock.js'
import {previewWait} from './skill-buffer.js'
import {shroudGuardEnd} from './wukong.js'
import {assistSweep} from './sweep-assist.js'

const distance=devaraActions.dash.distance/1000
const [,front,corner]=thunderBox
const reach=Math.hypot(distance+front,corner),limit=Math.atan2(corner,distance)
const start={x:0,y:0}
const steps=thunderFrames(0,{start,end:{x:distance,y:0},length:distance,at:0,dir:{x:1,y:0}},0)

function scansFor(g,u,origin,dir,at){
  const path=strikePath(origin,dir,distance)
  const dash={start:origin,end:path.end,length:path.left,dir,at}
  return thunderFrames(at,dash,0,0,0,thunderStop(g,u,dash))
}

// Keep the bot's original dash if it catches another visible hero.
export function thunderEngage(g,u,dir){
  const frames=scansFor(g,u,u,dir,g.time)
  return g.heroes.some(e=>e.hp&&e.team!==u.team&&!e.retired&&!g.concealed(e,u.team)&&frames.some(area=>{
    const p=orderedStrikePoint(g,u,e,area.at)
    return p&&!(e.untargetableUntil>area.at)&&coversStrike(area,u,dir,p)
  }))
}

export function assistThunder(g,u,target,direct,{lead,group,origin=u,wait=0}){
  if(!lead&&!group||!target?.hero||origin.x===target.x&&origin.y===target.y)return
  const at=advanceTime(g.time,wait/tickRate)
  function scans(dir){
    return scansFor(g,u,origin,dir,at).map(area=>({area,p:area.point,at:area.at}))
  }
  // Magic passes through physical immunity. A free second cast can
  // arrive just after the first one triggered Shroud's brief guard.
  function guardUntil(e){
    if(e.teleportGuards||g.practice?.guard.has(e))return Infinity
    if(e.shroud>g.time&&u.lightningDash){
      const hit=thunderContact(g,u,e)
      if(hit&&hit.at<e.shroud&&!(e.invulnerable>hit.at))return shroudGuardEnd(hit.at)
    }
    return e.shroud
  }
  return assistSweep(g,u,target,direct,{lead,group,origin,wait,steps,corner,limit,distance,reach,scans,guardUntil})
}

export function tapThunder(g,target,direct,locked,origin,wait){
  const u=g.player,{groupAim,leadAim:lead}=g.settings,group=groupAim&&!locked
  if(!lead&&!group)return
  wait??=Math.round(previewWait(g,0)*tickRate)
  return assistThunder(g,u,target,direct,{lead,group,origin,wait})
}
