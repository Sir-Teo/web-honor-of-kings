import {advanceTime,tickRate} from './match-clock.js'
import {strikeDash,strikeDashPoint} from './strike-motion.js'
import {moonslash} from './ying-timing.js'
import {cloudFrames} from './ying.js'
import {activeCloud,cloudHit,slowPath} from './cloud-aim.js'
import {strikeAim} from './strike-aim.js'
import {coversStrike,strikeRange} from './strike-shapes.js'
import {windows,turn,facing} from './aim-windows.js'
import {targetable} from './targeting.js'
import {projectileStride,strideSamples,maxStrideSpeed,walkPending} from './stride.js'
import {previewWait} from './skill-buffer.js'
import {projectSequence} from './team-aid.js'
import {dist} from './kits.js'

// Each cut can connect once. Its first active tick and last chance
// to catch a late entrant both come from the action's contact window.
const samples=[]
for(const [cut,dt] of moonslash.hits.entries()){
  const end=dt+moonslash.active[cut]
  for(let n=Math.ceil(dt*tickRate-1e-8);n/tickRate<end-1e-8;n++)samples.push({n,cut})
}
const second=samples.findIndex(s=>s.cut===1)
const launchValue=3,maximum=launchValue+moonslash.hits.length

// Only used after the normal search returns no visible target.
// A crossing can enter on the final active tick of either cut.
export function moonEntry(g,e,origin){
  const start=advanceTime(g.time,previewWait(g,0))
  for(const {n} of samples){
    const p=strikeDashPoint(g,e,advanceTime(start,n/tickRate))
    if(p&&dist(origin,p)<=moonslash.hi)return p
  }
}

// A pending dash can slow a crossing target before the first cut.
// Only adjust the private stride samples, once per visible runner.
function approach(g,u,e,track,scans,dash,cloud){
  const pending=walkPending(g,e)
  if(!cloud?.length)return strideSamples(e,track,scans,pending)
  const steps=Array.from({length:scans.at(-1).n},(_,i)=>({n:i+1}))
  const points=[null,...strideSamples(e,track,steps,pending)]
  for(const area of cloud){
    if(area.n>scans[0].n||dash.seen.has(e))break
    const frame={area,n:area.n,p:area.point,at:area.at}
    const hit=cloudHit(u,e,frame,points[area.n],dash)
    if(!hit)continue
    const [event]=projectSequence(g,e,[hit])
    if(!event?.hp)return
    if(!event.controlImmune&&!event.cleansed)slowPath(e,points,track,frame,dash)
    break
  }
  return scans.map(s=>points[s.n])
}

// An opening launch holds the hero through the start of cut two.
// Physical immunity can expire between impacts without preventing control.
function score({e,points},origin,v,times){
  let hits=0,used
  for(let j=0;j<samples.length;j++){
    const {cut}=samples[j],at=times[j]
    if(used===cut||e.untargetableUntil>at)continue
    const point=points?points[j]:e
    if(!point||!coversStrike(moonslash,origin,v,point))continue
    used=cut
    if(e.invulnerable>at||e.shroud>at)continue
    if(!(e.immune>at))hits++
    if(!cut&&!(e.indomitable>at))return launchValue+hits+Number(!(e.immune>times[second]))
  }
  return hits
}

export function tapMoon(g,target,direct,locked,origin,wait){
  const {leadAim:lead,groupAim}=g.settings,group=groupAim&&!locked
  if(!target?.hero||!lead&&!group)return
  const offset=Math.round((wait??previewWait(g,0))*tickRate)
  return assistMoon(g,g.player,target,direct,{lead,group,origin,offset})
}

export function assistMoon(g,u,target,direct,{lead,group,origin=u,offset=0}){
  const scans=offset?samples.map(s=>({n:s.n+offset})):samples
  const times=scans.map(s=>advanceTime(g.time,s.n/tickRate))
  const fallback=()=>group?strikeAim(g,u,moonslash,target,direct,null,{origin,at:times[0]}):undefined
  if(!lead)return fallback()
  const paths=[],reach=strikeRange(moonslash)+maxStrideSpeed*scans.at(-1).n/tickRate
  const dash=activeCloud(u),cloud=dash&&cloudFrames(g.time,dash,u.stun)
  for(const e of group?g.heroes:[target]){
    if(e.team===u.team||e.retired||!strikeDash(e)&&dist(origin,e)>reach||!targetable(e,g.time)||e.returning||g.concealed(e,u.team)||
      e.shroud>times[0]||e.invulnerable>times[0])continue
    if(strikeDash(e)||e.halberd){
      paths.push({e,points:times.map(at=>strikeDashPoint(g,e,at))})
      continue
    }
    const track=projectileStride(g,u,e)
    const points=track&&approach(g,u,e,track,scans,dash,cloud)
    if(track&&!points)continue
    paths.push({e,points})
  }
  const main=paths.find(p=>p.e===target)
  if(!main)return
  if(!paths.some(p=>p.points))return fallback()
  const retain=!strikeDash(target)&&!target.halberd&&coversStrike(moonslash,origin,direct,target)
  // One primary point outweighs every possible secondary hit combined.
  const weight=1+(paths.length-1)*maximum
  function rank(v){
    if(retain&&!coversStrike(moonslash,origin,v,target))return 0
    const primary=score(main,origin,v,times)
    if(!primary)return 0
    let value=primary*weight
    for(const p of paths)if(p!==main)value+=score(p,origin,v,times)
    return value
  }
  const initial=rank(direct)
  if(initial===maximum*(weight+paths.length-1))return
  const cuts=[]
  for(const p of paths){
    if(!p.points||p===main&&retain)windows(cuts,moonslash,origin,p.e)
    if(p.points)for(const point of p.points)if(point)windows(cuts,moonslash,origin,point)
  }
  cuts.sort((a,b)=>a-b)
  let best=initial,room=0,dot=-Infinity,choice
  for(let j=0;j<cuts.length;j++){
    const width=(cuts[j+1]??cuts[0]+turn)-cuts[j]
    if(width<1e-8)continue
    const dir=facing(cuts[j]+width/2),value=rank(dir)
    if(value<=initial)continue
    const align=dir.x*direct.x+dir.y*direct.y
    if(value>best||value===best&&(width>room+1e-8||Math.abs(width-room)<1e-8&&align>dot)){
      choice=dir
      best=value
      room=width
      dot=align
    }
  }
  return choice
}
