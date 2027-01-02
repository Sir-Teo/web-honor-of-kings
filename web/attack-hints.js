import {fork} from './unit.js'
import {attackBoundary} from './attack-limits.js'
import {attackScene} from './attack-landing.js'
import {attackHint as clip} from './assets/attack-hints.js'
import {attackButtons} from './assets/attack-buttons.js'
import {crystalFinish,structureBlocked} from './structures.js'
import {isolationHint,laneForecast,lastHitHint,leavingRange,minionReach} from './lane-impact.js'
import {lastHitGold} from './farming.js'
import {actionBlocked,swingBlocked,attackBuffer,attackTapWindow,basicDeadline,basicReady} from './attack-speed.js'
import {advanceTime,tickRate,tenthsLeft,impactTime} from './match-clock.js'
import {defensePath} from './attack-forecast.js'
import {canLoseCover,tapProvokesDefense} from './tower-risk.js'
import {dist} from './kits.js'
import {barrageReady,barrageRounds} from './luban.js'
import {queuedAttack,auxiliaryMode,queuedCastBlocksAttack} from './targeting.js'
import {afterPrecisionLift,tapPosition,tapRangeRisk,stopToStay} from './attack-reach.js'

const diameter=attackButtons.tower.size
const lightSize=clip.size.map(n=>100*n/diameter+'%').join(' ')
const scale=(w,h)=>'scale('+w/diameter+','+h/diameter+')'

// Only allocate the animated layers when a structure comes into reach.
// The steady light underneath them also works with reduced motion.
function structureLight(button){
  const parent=button.querySelector('.attackLight')
  const layer=()=>parent.appendChild(document.createElement('i'))
  const outer=layer(),fixed=layer(),spin=layer(),inner=layer()
  fixed.style.transform=scale(...clip.size)
  spin.className='spin'
  const spinScale=scale(...clip.spin)
  function draw(el,alpha,w,h){
    el.style.opacity=alpha
    if(alpha>0)el.style.transform=scale(w,h)
  }
  return index=>{
    const [a,w,h,b,angle,c,d,iw,ih]=clip.frames[index]
    draw(outer,a,w,h)
    fixed.style.opacity=b
    spin.style.opacity=c
    if(c>0)spin.style.transform=spinScale+' rotate('+angle+'deg)'
    draw(inner,d,iw,ih)
  }
}

// A white bar can be a rough threshold during recovery. Light the
// helmet only for a tap that can start or reserve the predicted swing.
export function lastHitGuide(g,reach,previews=new Map(),unit){
  const {player:u,time:t,input}=g
  const press=advanceTime(t,1/tickRate)
  if(g.replay||g.botPlayer||g.winner!=null||!u.hp||input.bufferedAttack||queuedCastBlocksAttack(input)||u.recall||u.windup||
     u.stun>press||u.moonUntil>press||u.chargingAt!=null||actionBlocked(g,u,press))return
  const deadline=basicDeadline(u)
  if(swingBlocked(u,press)){
    const dash=u.chargeDash||u.sweepDash
    if(!dash||dash.end>deadline||basicReady(u,press))return
  }
  if(unit===undefined)unit=g.auxiliaryTarget('minion',reach,1,previews)
  if(!unit||unit.kind!=='minion'||unit.teleportGuards||unit.immune>t||unit.untargetableUntil>t)return
  const buffer=input.aiming||input.preview?0:attackBuffer
  if(!basicReady(u,press+buffer)){
    // An incoming hit can put a soldier into finishing range before
    // recovery ends, even while its current health bar is still red.
    const start=Math.ceil((deadline-t)*tickRate-1e-8),d=dist(u,unit)
    if(d>attackBoundary(g.attackReach(u,t+start/tickRate)))return
    const hit=previews.get(unit)??laneForecast(g,u,unit,d,start,previews,1)
    if(hit.hp<=0||hit.hp>hit.damage)return
    const tracked=hit.reach??minionReach(g,unit,1,start,previews)
    if(tracked?.escape)return tracked.stop?{stop:unit}:{escaping:unit,point:tracked.escape}
    return {wait:tenthsLeft(deadline-buffer,press)+'s'}
  }
  if(!lastHitHint(g,unit,previews)){
    const tracked=previews.get(unit)?.reach
    if(tracked?.stop)return {stop:unit}
    if(tracked?.needsIsolation)return {isolation:unit}
    if(tracked?.escape)return {escaping:unit,point:tracked.escape}
    // Recommend stopping only if the full volley still wins this minion.
    // The stationary forecast needs its own shot timing and target choice.
    if(u.hero.id!==112||!barrageReady(u,t)||barrageRounds(g,u)!==1||unit.kind!=='minion'||
       !basicReady(u,press+buffer)||input.aiming||input.preview)return
    const still=Object.create(g)
    still.input={...input,move:{x:0,y:0}}
    const full=new Map()
    if(lastHitHint(still,unit,full)&&still.auxiliaryTarget('minion',reach,1,full)===unit)return {stop:unit}
    return
  }
  const risk=!previews.get(unit)?.reach?.inside&&tapRangeRisk(g,unit)
  if(risk)return risk===stopToStay?{stop:unit}:undefined
  return {unit,gold:lastHitGold(g,unit,previews.get(unit)?.finish)}
}

// The button and field share the next input tick, including the early
// queue window. A basic-only layout must respect the saved hero lock.
export function crystalGuide(g,target){
  const {player:u,time:t,input,settings}=g
  if(target!==undefined&&target?.kind!=='base')return
  const press=advanceTime(t,1/tickRate)
  if(settings.lastHitHints===false||g.replay||g.botPlayer||g.winner!=null||!u.hp||u.windup||
     input.bufferedAttack||queuedCastBlocksAttack(input)||input.aiming||input.preview||input.cancel||input.movePreview||
     actionBlocked(g,u,press)||swingBlocked(u,press))return
  const base=crystalFinish(g,u,attackBuffer,1)
  if(!base)return
  if(settings.advanced){
    if(target===undefined)target=g.auxiliaryTarget('tower')
  }else{
    if(input.precision)return
    const scene=Object.create(g)
    scene.input={...input,attackMode:'basic',autoTarget:null}
    target=scene.attackTarget()
  }
  if(target!==base)return
  const risk=tapRangeRisk(g,base)
  const ready=basicReady(u,press)
  return {base,risk,label:risk||(ready?'Final hit ready':'Queue final hit')}
}

// Manual taps remain available. Evaluate all three filters independently
// at the first possible windup, even if only one of them has a lock.
export function attackRisks(g,reach,previews,lane,structure){
  const {player:u,time:t,input,settings}=g
  const press=advanceTime(t,1/tickRate)
  if(settings.shotWarnings===false||g.replay||g.botPlayer||g.winner!=null||!u.hp||u.recall||
     input.aiming||input.preview||input.cancel||input.movePreview||queuedCastBlocksAttack(input)||
     u.stun>press||u.moonUntil>press||u.chargingAt!=null||actionBlocked(g,u,press)||swingBlocked(u,press)||
     !basicReady(u,press+attackBuffer))return
  const queued=input.bufferedAttack&&queuedAttack(g)
  if(input.bufferedAttack&&!queued?.target)return
  return defenseRisks(g,{queued,reach,previews,lane,structure})
}

export function fireWarning(g,source){
  if(source)return (g.player.hero.id===174?'May draw ':'Draws ')+source+' fire'
}

export function directAttackRisk(g,target){
  return directAttackRisks(g,[target])?.[0]
}

// A direct tap replaces any reservation. Forecast only attackable
// choices, sharing one scan and the field's current sight across the arc.
export function directAttackRisks(g,targets,hidden){
  g=attackScene(g)
  if(!targets.length||g.settings.shotWarnings===false||g.replay||g.botPlayer||g.winner!=null||
     !basicReady(g.player,g.time+attackTapWindow))return
  if(g.input.bufferedAttack){
    const scene=Object.create(g)
    scene.input={...g.input,bufferedAttack:null}
    g=scene
  }
  return defenseRisks(g,{targets,hidden})
}

function defenseRisks(g,{queued,reach,previews,lane,structure,targets,hidden}){
  const {player:u,time:t,input,settings}=g
  const moving=input.move.x||input.move.y||input.flick
  let risk,scene,path,choices
  function add(key,target){
    if(!target)return
    // Even for the same unit, lifting Attack can hold a step that an
    // auxiliary tap would take while the wheel stays open.
    const lift=!!(moving&&input.precision&&!queued&&key==='basic')
    const same=choices.find(c=>c.target===target&&c.lift===lift)
    if(same){same.keys.push(key);return}
    // A ready swing sees the current position. The second sample is
    // the first to include a walk, even when no queue is needed.
    const track=path.tracks(target)?path:undefined
    const ticks=Math.round((scene.time-t)*tickRate)
    const steps=track&&ticks>1?Array.from({length:ticks},(_,i)=>track.point(target,t+(i+1)/tickRate)):undefined
    // Portrait and health-bar taps reserve a strike even when it is
    // ready now. Only an actual Attack hold can stop that walking step.
    const reserved=!!(targets||queued)
    const start=moving||steps?tapPosition(lift?afterPrecisionLift(g):g,target,scene.time,1,steps,true,reserved):u
    if(!start)return
    // A step during recovery can change the angle of a splash or
    // cancel the attack. Keep live positions and facing untouched.
    const actor=start===u?path.actor:Object.assign(fork(path.actor),start)
    choices.push({keys:[key],actor,target,lift,track})
  }
  for(const d of g.defenses){
    if(!canLoseCover(g,u,d,moving))continue
    if(!scene){
      scene=Object.create(g)
      choices=[]
      // Predict attack buffs at windup without revealing hidden defenders.
      const at=impactTime(t,basicDeadline(u)-t)
      scene.concealed=hidden?unit=>hidden.has(unit):g.concealed.bind(g)
      // Read visible motion at the painted tick, before advancing to windup.
      const sight=hidden?Object.assign(Object.create(g),{concealed:scene.concealed}):g
      path=defensePath(sight,u,settings.leadAim,at)
      if(targets){
        scene.time=at
        for(let i=0;i<targets.length;i++)add(i,targets[i])
      }else if(queued){
        // A reservation can outlive its button or portrait. Only mark
        // the control that owns it until the swing starts or is canceled.
        const owner=settings.advanced&&auxiliaryMode(queued.mode)?queued.mode:'basic'
        scene.time=at
        add(owner,queued.target)
      }else{
        // A new press clears the previous follow-up. A hold can keep it.
        // Resolve the lock on a copy so drawing cannot clear live input.
        scene.input=Object.create(input)
        scene.input.attackMode=input.attackMode==='hero'?'hero':'basic'
        if(!input.attack||input.attackMode!=='basic'||moving)scene.input.autoTarget=null
        const aim=input.precision
        const main=aim&&!aim.pending&&!aim.opening?aim.target:scene.attackTarget(reach)
        scene.time=at
        add('basic',main)
        if(settings.advanced){
          if(lane===undefined)lane=g.auxiliaryTarget('minion',reach,1,previews)
          if(structure===undefined)structure=g.auxiliaryTarget('tower',reach)
          add('minion',lane)
          add('tower',structure)
        }
      }
    }
    const name=d.kind==='tower'?'tower':'crystal'
    for(const {keys,actor,target,track} of choices){
      scene.player=actor
      if(!tapProvokesDefense(scene,actor,target,d,track))continue
      risk??={}
      for(const key of keys)risk[key]=risk[key]&&risk[key]!==name?'tower and crystal':name
    }
  }
  return risk
}

export function bindAttackHints(g,buttons,reduced,describeControl){
  const {minion,tower}=buttons
  minion.style.setProperty('--light-size',lightSize)
  tower.style.setProperty('--light-size',lightSize)
  let tick,hover,shots,unitCount,bag,aiming,buffer,enabled=false,structure=null
  let lock,precision,mode,advanced,warnings,display,moveX,moveY,flick,deadline,lead
  const motions=[]
  let start,paint,index=-1,finishing,charged=false
  const end=clip.frames.length-1
  return (steps,remainder,previews)=>{
    const {settings,player,input,time}=g
    const show=settings.lastHitHints!==false&&player.hp>0
    const active=settings.advanced&&show
    const warn=settings.shotWarnings!==false&&player.hp>0
    // Input and shop transactions can change targets between ticks. Avoid repeating
    // the lane forecast and both scans for identical presentation frames.
    // Held aim allows a ready Last Hit. Releasing into a queued skill
    // can claim the next tick before the attack can start.
    const aim=input.bufferedSkill||!!(input.aiming||input.preview||input.cancel||input.movePreview)
    // Empty red aim clears the lock. The center and an unsampled Tap
    // opening still use smart targeting, even within the same tick.
    const wheel=input.precision
    const precise=wheel&&!wheel.pending&&!wheel.opening?wheel.target??false:wheel
    const due=basicDeadline(player)
    // Practice can start a dash on a paused clock. Invalidate the
    // tower warning on both a new route and its end.
    const primed=warn&&player.charge>time
    let motionChanged=charged!==primed
    charged=primed
    if(warn&&g.heroes)for(let i=0;i<g.heroes.length;i++){
      const e=g.heroes[i]
      const route=e.hammerDash||e.sweepDash||e.leap||e.dianMotion||e.star||e.nimbus||e.staffDash||
        e.chargeDash||e.lightningDash||e.tempestDash||e.vault||e.halberd
      if(motions[i]!==route){motions[i]=route;motionChanged=true}
    }
    const changed=steps||motionChanged||flick!==input.flick||moveX!==input.move.x||moveY!==input.move.y||tick!==time||
      hover!==input.hover||shots!==g.shots||unitCount!==g.units.length||bag!==player.bag||
      aiming!==aim||buffer!==input.bufferedAttack||lock!==input.lock||precision!==precise||
      mode!==input.attackMode||advanced!==settings.advanced||deadline!==due||lead!==settings.leadAim
    if(show!==enabled||warn!==warnings||(show||warn)&&changed){
      tick=time
      deadline=due
      lead=settings.leadAim
      flick=input.flick
      moveX=input.move.x
      moveY=input.move.y
      hover=input.hover
      shots=g.shots
      unitCount=g.units.length
      bag=player.bag
      aiming=aim
      buffer=input.bufferedAttack
      lock=input.lock
      precision=precise
      mode=input.attackMode
      advanced=settings.advanced
      warnings=warn
      enabled=show
      const scene=attackScene(g)
      if(scene!==g)previews=new Map()
      const reach=scene.attackReach()
      const lane=active?scene.auxiliaryTarget('minion',reach,1,previews):undefined
      const target=active?scene.auxiliaryTarget('tower',reach):undefined
      const hint=active?lastHitGuide(scene,reach,previews,lane):undefined
      const risk=warn?attackRisks(scene,reach,previews,lane,target):undefined
      if(risk||display?.risk)for(const key of ['basic','minion','tower']){
        if(risk?.[key]===display?.risk?.[key])continue
        const button=buttons[key]
        if(risk?.[key])button.dataset.towerRisk=fireWarning(g,risk[key])
        else delete button.dataset.towerRisk
        describeControl(button)
      }
      const guide=display?.lastHit
      const crystal=show?crystalGuide(scene,target):undefined
      display={risk,lastHit:hint,crystal}
      if(hint?.wait!==guide?.wait||hint?.gold!==guide?.gold||hint?.stop!==guide?.stop||hint?.escaping!==guide?.escaping||
         hint?.isolation!==guide?.isolation){
        minion.classList.toggle('empowered',!!hint?.unit)
        if(hint?.wait)minion.dataset.wait=hint.wait
        else delete minion.dataset.wait
        if(hint)minion.dataset.lastHit=hint.isolation?isolationHint:hint.escaping?leavingRange:hint.stop?'Stand still to finish':hint.wait?
          'Last hit in '+hint.wait:'Last hit ready · '+hint.gold+' gold'
        else delete minion.dataset.lastHit
        describeControl(minion)
      }
      const next=target&&!structureBlocked(g,player,target)?target:null
      const finish=active?crystal?.label:undefined
      if(finish!==finishing){
        finishing=finish
        tower.classList.toggle('finalHit',!!finish&&!crystal.risk)
        if(finish)tower.dataset.crystal=finish
        else delete tower.dataset.crystal
        describeControl(tower)
      }
      if(next!==structure){
        if(start!=null&&paint)paint(end)
        structure=next
        tower.classList.toggle('empowered',!!next)
        // A change to the system preference can precede the media event.
        start=next&&!matchMedia(reduced.media).matches?time:null
        index=-1
      }
    }
    if(start==null)return display
    const frame=reduced.matches?end:Math.min(end,Math.floor((time-start+remainder)*clip.rate+1e-8))
    if(frame===index)return display
    index=frame
    paint??=structureLight(tower)
    paint(index)
    if(index===end)start=null
    return display
  }
}
