import {skillCost} from './skill-mana.js'
import {strikeDash,strikeDashPoint} from './strike-motion.js'
import {drawInterrupted} from './control.js'
import {shape} from './aim.js'
import {slingRelease,slingBox,slingDistance,slingBack} from './gao-motion.js'
import {strikeBefore} from './gao-aim.js'
import {slingFollowup} from './shot-forecast.js'
import {shadowDamage} from './gao.js'
import {facing,margin,sweepWindows,turn} from './aim-windows.js'
import {contactOrder,daggerSpeed} from './projectiles.js'
import {sweepFrames,stridePositions,maxStrideSpeed} from './stride.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {queuedHeading,gaoOrigin} from './dash.js'
import {strikeFacing} from './strike-aim.js'
import {previewWait,skillDelay} from './skill-buffer.js'
import {coversStrike} from './strike-shapes.js'

// Each step covers the old rear edge through the new front. On launch
// the center starts at the hands and cannot reach behind the caster.
function slingFrames(g,p,bot=false){
  const flying=p&&!p.drawing
  const release=flying?g.time:p?.release??advanceTime(g.time,(bot?0:previewWait(g,1))+slingRelease)
  const left=flying?p.left:slingDistance
  const {front,radius:width}=slingBox
  const area={lo:-front,hi:left+front,width}
  const steps=sweepFrames(g.time,{area,front,speed:daggerSpeed,release,duration:left/daggerSpeed})
  const rear=flying?-slingBack(p):0
  for(const s of steps)s.lo=Math.max(s.lo,rear)
  return steps
}

// The dagger resolves after takeoff checks and before hero dashes.
// Use that same pose for lane stops, camp damage and manual headings.
function position(g,e,at,walk){
  return e.halberd||strikeDash(e)?strikeDashPoint(g,e,at,true):walk?walk(e,at):e
}

// Resolve contacts before each walk. A blocked hero still stops the
// dagger. A completed Recall or an untargetable hero leaves it flying.
function trace(g,u,origin,v,steps,point,hidden,{shot,units=g.units,before,power}={}){
  const last=steps.at(-1)
  const range=Math.hypot(last.hi,last.width)+1e-8+(point?maxStrideSpeed*(last.n-(g.nextWalker==null?1:0))/tickRate:0)
  const hits=[]
  for(const e of units){
    if(e.team===u.team||!e.hp||e.kind==='tower'||e.kind==='base'||e.returning||shot?.seen.has(e))continue
    if(!strikeDash(e)&&!e.halberd&&(Math.abs(e.x-origin.x)>range||Math.abs(e.y-origin.y)>range))continue
    if(hidden(e))continue
    for(const step of steps){
      if(e.recall>g.time&&e.recall<step.at-1e-8)break
      if(e.untargetableUntil>step.at)continue
      const p=position(g,e,step.at,point)
      if(!p||!coversStrike(step,origin,v,p))continue
      const d=(p.x-origin.x)*v.x+(p.y-origin.y)*v.y
      const hit={target:e,p,d,at:step.at}
      const prior=e.hero&&before?.(e,step.at)
      if(prior){
        hit.followup=slingFollowup(g,u,e,prior,step.at,power,shot&&!shot.drawing?u:origin)
        if(!hit.followup)break
      }
      hits.push(hit)
      break
    }
  }
  hits.sort((a,b)=>a.at-b.at||contactOrder(a.d,b.d))
  const stop=hits.findIndex(h=>h.target.hero)
  if(stop>=0)hits.length=stop+1
  return hits
}

// A camp may have stepped toward a pack mate’s attacker. Compare its
// projected position with the visible hero stop on the same sweep.
export function slingReachesCamp(g,p,target,point,at){
  const steps=slingFrames(g,p),step=steps.find(s=>Math.abs(s.at-at)<1e-8)
  if(!step||!coversStrike(step,p,p.v,point))return false
  const [stop]=trace(g,p.u,p,p.v,steps,null,e=>g.concealed(e,p.u.team),{shot:p,units:g.heroes})
  if(!stop||stop.at>at+1e-8)return true
  if(stop.at<at-1e-8)return false
  const d=(point.x-p.x)*p.v.x+(point.y-p.y)*p.v.y
  const order=contactOrder(d,stop.d)
  return order<0||order===0&&g.units.indexOf(target)<g.units.indexOf(stop.target)
}

export function slingPreview(g,flash,hidden,{committed=false}={}){
  const {player:u,input}=g
  if(u.hero.id!==153||!u.hp||g.botPlayer||g.replay||g.winner!=null||input.cancel||input.castError)return
  const spec=shape(u.hero,1),held=input.preview&&input.shape===spec
  if(input.preview&&!held&&!flash&&!committed)return
  const shot=g.daggers.findLast(p=>p.u===u&&p.sourceLife===u.life)
  if(committed&&!shot)return
  const q=!shot&&!held&&input.bufferedSkill?.i===1&&input.bufferedSkill
  if(!held&&!shot&&!q)return
  if(shot?.drawing&&drawInterrupted(u,impactTime(g.time,0)))return
  const delay=!shot&&skillDelay(g,1)
  if(delay&&(!delay.queue||!delay.ticks))return
  const wait=(delay?.ticks??0)/tickRate
  // Flash relocates the hands, never the committed bearing or a flying dagger.
  const origin=shot?.drawing?flash||u:shot||gaoOrigin(g,u,1,wait)
  let v=shot?.v||input.preview
  if(q){
    if(u.teleport||u.recall||g.time+wait>q.until+1e-8||!u.ranks[1]||u.cd[1]>g.time||u.mana<skillCost(u,1))return
    const aim=queuedHeading(g,q,origin)
    if(!aim)return
    v=strikeFacing(u,aim.dir)
    if(!q.portrait&&!q.aim&&aim.target?.hero&&g.settings.leadAim)v=tapSling(g,u,aim.target,v,origin)
  }
  const point=g.settings.leadAim&&stridePositions(g,u)
  const power=shot?.damage??shadowDamage(u.ranks[1]-1,u.bonus?.attack||0,1)
  const before=strikeBefore(g,(e,at)=>position(g,e,at,point))
  const steps=slingFrames(g,shot)
  const contacts=trace(g,u,origin,v,steps,point,hidden,{shot,before,power})
  const trails=[]
  for(const hit of contacts){
    hit.sling=true
    hit.attackPoint=shot&&!shot.drawing?u:origin
    hit.power=power
    hit.magic=false
    if(hit.target.hero&&hit.p!==hit.target)trails.push({target:hit.target,p:hit.p,inside:true})
  }
  const stop=contacts.at(-1)
  // Show a dodge only if the original position would have been hit
  // before any other visible hero stopped the dagger.
  for(const e of g.heroes){
    if(!strikeDash(e)||e.team===u.team||!e.hp||shot?.seen.has(e)||e===stop?.target||hidden(e))continue
    const step=steps.find(s=>coversStrike(s,origin,v,e))
    if(!step||e.untargetableUntil>step.at)continue
    const d=(e.x-origin.x)*v.x+(e.y-origin.y)*v.y
    if(stop?.target.hero&&(stop.at<step.at||stop.at===step.at&&stop.d<=d))continue
    const p=strikeDashPoint(g,e,step.at,true)
    if(p&&p!==e)trails.push({target:e,p,inside:false})
  }
  const guide=stop?.target.hero?{...spec,reach:Math.max(0,stop.d)}:spec
  return {origin,v,spec,guide,slot:1,draw:!!q||shot?.drawing,planned:!shot,contacts,trails}
}

// Only adjust a tap that would miss a moving hero. Test the widest
// headings first, retaining direct aim if another hero would intercept.
export function tapSling(g,u,target,direct,origin=u){
  return slingBearing(g,u,target,direct,origin,false)??direct
}

export function botSling(g,u,target,direct){
  return slingBearing(g,u,target,direct,u,true)
}

function slingBearing(g,u,target,direct,origin,bot){
  const point=stridePositions(g,u),steps=slingFrames(g,null,bot)
  if(!bot&&!strikeDash(target)&&!target.halberd&&point(target,steps[0].at)===target)return direct
  const hidden=e=>g.concealed(e,u.team)
  const reaches=v=>trace(g,u,origin,v,steps,point,hidden,{units:g.heroes})[0]?.target===target
  if(reaches(direct))return direct
  const windows=e=>sweepWindows(origin,steps,steps.map(s=>position(g,e,s.at,point)))
  const ranges=windows(target)
  ranges.sort(([a,b],[c,d])=>(d-c)-(b-a))
  for(const [a,b] of ranges){
    if(b-a<2*margin)continue
    const v=facing((a+b)/2)
    if(reaches(v))return v
  }
  if(!strikeDash(target)||!ranges.length)return null
  // A closer hero may cover the middle but leave a side open. Split
  // the target windows at visible blockers, then verify first contact.
  const edges=[]
  for(const e of g.heroes){
    if(e===target||e.team===u.team||!e.hp||hidden(e))continue
    for(const pair of windows(e))for(const angle of pair)edges.push(angle-turn,angle,angle+turn)
  }
  let best,room=2*margin
  for(const [a,b] of ranges){
    const cuts=[a,...edges.filter(x=>x>a&&x<b).sort((x,y)=>x-y),b]
    for(let i=1;i<cuts.length;i++){
      const width=cuts[i]-cuts[i-1]
      if(width<=room)continue
      const v=facing((cuts[i]+cuts[i-1])/2)
      if(reaches(v)){best=v;room=width}
    }
  }
  return best??null
}
