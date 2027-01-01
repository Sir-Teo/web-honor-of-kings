import {devaraActions} from './assets/devara-actions.js'
import {thunderHands,judgmentOrigins} from './assets/shot-origins.js'
import {dashDuration,dashTravel,thunderPoint,echoRise,echoRadius,thunderRange} from './devara-motion.js'
export {thunderRange}
import {judgmentPlan,tapJudgment} from './judgment-aim.js'
import {lineRelease} from './line-release.js'
import {previewWait} from './skill-buffer.js'
import {strikeDash,orderedStrikePoint} from './strike-motion.js'
import {thunderOrigin,thunderStop} from './dash.js'
import {judgmentStep,judgmentRelease,judgmentRadius,judgmentRecovery} from './judgment.js'
export {judgmentSpeed,judgmentDelay,judgmentStep,judgmentRadius} from './judgment.js'
import {finishDraw} from './movement.js'
import {prepareShot,releaseShot,launchPoint} from './global-shot.js'
export {thunderHands,judgmentRelease}
import {fieldLift,weaponOffset,confirmShot} from './attack-motion.js'
import {contact,thunderSound} from './impact-audio.js'
import {basicHit} from './weapons.js'
import {thunderClips} from './heroes.js'
import {shape} from './aim.js'
import {dist,restore,shieldTotal} from './kits.js'
import {open,travel} from './nav.js'
import {enemyDistance} from './targeting.js'
import {destination,halberdPoint,halberdPosition} from './lu-bu.js'
import {advanceTime,tickRate} from './match-clock.js'
import {projectileStride,strideSamples} from './stride.js'
import {boltCount,boltDelay,boltPower,boltShield,landingPower,echoLanding,nextBolt} from './millennium-echo.js'
import {magicDamage,healthValue} from './effect-values.js'

export {boltPower as legacyDamage}

const {primary,splash,heal,punchRate,skills,shield:dashShield}=devaraActions
const progress=u=>((u.level??1)-1)/14
export function punchInterval(interval,u,t,v){
  const combo=u.thunderHit>t&&(!v||unit(v))||u.thunderUntil>t&&u.thunderStep
  return interval*(combo?punchRate.base-punchRate.loss*progress(u):punchRate.first)/10000
}

const unit=e=>e.kind!=='tower'&&e.kind!=='base'
const resolve=(u,n)=>u.resolve=Math.min(6,(u.resolve||0)+n)
export const judgmentStun=.35
export const thunderDamage=(u,i)=>magicDamage(skills[i],u.ranks[i]-1,u.magic||0)
export const thunderShield=u=>healthValue(dashShield,u.ranks[0]-1,u)
export const enhancedHeal=u=>healthValue(heal,0,u)+heal.levelGain*progress(u)
const bonusDamage=(row,u)=>magicDamage(row,0,u.magic||0)+row.levelGain*progress(u)
export const enhancedDamage=u=>bonusDamage(primary,u)
export const waveDamage=u=>bonusDamage(splash,u)
export const wavePhysical=power=>power*splash.physical/10000

const {attacks,waves,dash,echo,judgment}=devaraActions
export const boltSpeed=devaraActions.boltSpeed/1000
export const inPunchRange=(u,v,t)=>dist(u,v)<=attacks[u.thunderHit>t&&unit(v)?3:0].close/1000

// A1, A2 and A3 advance one shared chain. Each action selects its punch
// or lightning clip by range. The empowered action returns to A1.
function thunderTiming(u,v,t,rate){
  const enhanced=u.thunderHit>t&&unit(v),legacyPose=u.legacyUntil>t,melee=inPunchRange(u,v,t)
  const step=enhanced?3:u.thunderUntil>t?u.thunderStep:0
  const action=attacks[step],index=melee?step:step+4
  const hand=thunderHands[+legacyPose][index]
  const duration=action.recovery/(1000*rate)
  const delay=(melee?action.punch:action.release)/(1000*rate)
  // Atk5–7 choose the hand when the swing starts. A1B12 checks
  // the form buff when the ranged action launches, after the windup.
  const legacy=melee||enhanced?legacyPose:u.legacyUntil>t+delay+1e-8
  return {enhanced,legacy,legacyPose,melee,step,index,hand,duration,delay}
}

export function thunderImpact(u,v,t,rate,d){
  const {delay,melee,legacy,enhanced}=thunderTiming(u,v,t,rate)
  const direct=legacy&&!melee&&!enhanced
  return {delay:delay+(melee||direct?0:d/boltSpeed),melee,direct}
}

export function thunderAttack(g,u,v,power,rate){
  const t=g.time
  const {enhanced,legacy,legacyPose,melee,step,index,hand,duration,delay}=thunderTiming(u,v,t,rate)
  g.cue(u,thunderSound((enhanced?2:0)+(melee?1:0),legacyPose))
  u.action=thunderClips[index]
  u.thunderStep=enhanced?0:(step+1)%3
  u.thunderUntil=advanceTime(t,devaraActions.comboWindow/1000)
  u.busy=t+duration
  const at=t+delay,offset=weaponOffset(u,at,hand)
  u.thunderWindup={v,roll:u.weaponRoll,life:v.life,melee,enhanced,legacy,power,hand,
    at,yaw:u.swingMotion.yaw,action:u.action,offset}
  u.swingMotion.legacy=legacyPose
  u.swingMotion.releasePose=hand[0]/hand[1]
}

// Intersect enemy centers with the swept horizontal footprint. The primary
// has a separate target lock, so it can never also receive a secondary hit.
function inSweep(e,start,dir,back,front,width){
  const x=e.x-start.x,y=e.y-start.y,along=x*dir.x+y*dir.y
  return along>=back-1e-8&&along<=front+1e-8&&Math.abs(x*dir.y-y*dir.x)<=width+1e-8
}

function sweep(g,u,start,dir,back,front,width,seen,hit){
  for(const e of g.enemies(u,Math.hypot(front,width)+1e-8,start)){
    if(!unit(e)||seen.has(e))continue
    if(!inSweep(e,start,dir,back,front,width))continue
    seen.add(e)
    hit(e)
  }
}

const edges=box=>[(box.forward-box.depth/2)/1000,(box.forward+box.depth/2)/1000,box.width/2000]
export const thunderBox=edges(dash.box)
export const punchReach=enhanced=>attacks[enhanced?3:0].close/1000+.6

export const punchBox=enhanced=>attacks[enhanced?3:0].box
export function punchSweep(g,u,v,dir,enhanced,hit){
  if(unit(v))sweep(g,u,u,dir,...edges(punchBox(enhanced)),new Set([v]),hit)
}

export function advanceThunderAttack(g,u){
  const {v,roll,life,melee,enhanced,legacy,power,hand,at,yaw,action,offset}=u.thunderWindup
  if(!u.hp||!v.hp||v.life!==life||u.stun>g.time||u.action!==action||g.concealed(v,u.team)){
    u.thunderWindup=null
    return
  }
  if(g.time+1e-8<at)return
  u.thunderWindup=null
  if(melee&&dist(u,v)>punchReach(enhanced))return
  confirmShot(u,at,g.time)
  const dir={x:Math.sin(yaw),y:Math.cos(yaw)}
  const start={x:u.x+offset.x,y:u.y+offset.y}
  const bonus=enhanced?enhancedDamage(u):0
  const shot={u,v,life,roll,melee,enhanced,legacy,damage:power,bonus,sourceLife:u.life}
  if(enhanced){
    u.thunderHit=0
    u.range=u.hero.range
  }
  if(melee){
    g.effect('fist',start,v,'#9ffaff',.22,enhanced?3:1.85)
    punchSweep(g,u,v,dir,enhanced,e=>{
      if(bonus)g.hurt(u,e,bonus,true,false,true,'Wish of the Living')
      if(e.hp)g.hurt(u,e,power,false,false,true)
    })
    return landThunder(g,shot)
  }

  if(legacy&&!enhanced){
    // Resolve at release in the same phase as the other ranged hits.
    g.shots.push({...shot,thunder:true,direct:true,x:u.x,y:u.y,flyAt:at})
    return
  }

  // The homing point starts at the caster. Interpolate the visible tip
  // from the sampled hand to the target without shortening the flight.
  // The lock and the piercing wave belong to a single empowered attack.
  if(enhanced)shot.recovery={life:u.life,spent:false}
  g.shots.push({...shot,thunder:true,x:u.x,y:u.y,flyAt:at,travel:0,distance:dist(u,v),
    speed:boltSpeed,boltX:start.x,boltY:start.y,boltHeight:hand[4]+fieldLift,
    height:hand[4]+fieldLift,handX:offset.x,handY:offset.y,hitRadius:0,secondary:enhanced})
  if(enhanced){
    const wave=waves[+legacy]
    const origin={x:u.x,y:u.y}
    g.thunderWaves.push({u,origin,dir,wave,at,splash:waveDamage(u),physical:wavePhysical(power),
      recovery:shot.recovery,seen:new Set([v]),age:0})
    const f=g.effect('fist',origin,origin,'#9ffaff',wave.visualEnd/1000,3)
    Object.assign(f,{start:at,waveForm:+legacy,dx:dir.x,dy:dir.y})
  }
}

function waveFront(wave,age){
  const travel=Math.min(wave.travel,Math.min(wave.span,Math.max(0,age-wave.launch))*wave.speed/1000)
  return (wave.forward+travel+wave.depth/2)/1000
}

export function thunderFist(f,t){
  if(f.waveForm==null)return f.end
  const wave=waves[f.waveForm],age=(t-f.start)*1000
  if(age<wave.launch||age+1e-6>=wave.end)return
  const d=waveFront(wave,age)
  return {x:f.p.x+f.dx*d,y:f.p.y+f.dy*d}
}

// Split at each width change so a wider part of Legacy cannot
// retroactively hit enemies beside the origin. Also used for aiming.
export function thunderSlices(wave,last,age,visit){
  // The final box stays active at the motion endpoint. Never award
  // a late entry on the tick that retires it. A large simulation step
  // crossing the entire flight still needs to sweep the moving part.
  if(age+1e-6>=wave.end){
    if(last+1e-6>=wave.launch+wave.span)return
    age=wave.launch+wave.span
  }
  for(const [i,[start,width]] of wave.widths.entries()){
    const end=wave.widths[i+1]?.[0]??wave.end
    if(start>age+1e-6||last>end)continue
    const next=Math.min(age,end)
    visit(waveFront(wave,last)-wave.depth/1000,waveFront(wave,next),width/2000)
    last=next
  }
}

export const thunderWave=legacy=>waves[+legacy]
// Count the primary target along with the three possible bounces.
export const echoLimit=4,echoDelay=echo.chainInterval/1000,echoReach=echo.chainRadius/1000
export const echoDamage=power=>power*echo.chainRate/10000

// A projected wave or bounce may reach a hero who is airborne now.
// Preserve spawn order and keep live scans on the ordinary match clock.
export function* thunderTargets(g,u,center,range,at){
  for(const e of g.units){
    if(!unit(e)||e.team===u.team||!e.hp)continue
    const p=halberdPoint(e,at)
    if(p&&enemyDistance(u,e,center,range,at,p)>=0)yield e
  }
}

export function echoTarget(g,u,source,seen,visible,point,margin=0,at){
  let next,distance=Infinity
  const origin=at!=null&&source.halberd?halberdPosition(source,at):point?point(source):source
  // A preview can include a runner approaching the search circle.
  // Compare projected centers in spawn order, keeping the first on ties.
  const radius=echoReach+margin
  const targets=at==null?g.enemies(u,radius,origin):thunderTargets(g,u,origin,radius,at)
  for(const e of targets){
    if(!unit(e)||seen.has(e)||visible&&!visible(e))continue
    const p=at!=null&&e.halberd?halberdPoint(e,at):point?point(e):e
    const d=dist(p,origin)
    if(d<=echoReach&&d<distance){next=e;distance=d}
  }
  return next
}

function recoverWave(g,u,recovery){
  if(!recovery||recovery.spent||!u.hp||u.life!==recovery.life)return
  recovery.spent=true
  restore(g,u,enhancedHeal(u))
}

export function advanceThunderWaves(g){
  if(!g.thunderWaves.length)return
  g.thunderWaves=g.thunderWaves.filter(p=>{
    const {u,origin,dir,wave,at,seen}=p
    const age=(g.time-at)*1000
    if(age+1e-6<wave.launch)return true
    thunderSlices(wave,p.age,age,(lo,hi,width)=>{
      sweep(g,u,origin,dir,lo,hi,width,seen,e=>{
        recoverWave(g,u,p.recovery)
        g.hurt(u,e,p.splash,true,false,true,'Wish of the Living')
        if(e.hp)g.hurt(u,e,p.physical,false,false,true,'Wish of the Living')
      })
    })
    p.age=age
    return age+1e-6<wave.end
  })
}

function legacyLink(g,from,to,link){
  const arc=g.effect('bolt',from,to,'#fff1bf',link.duration/1000)
  Object.assign(arc,{legacyLink:true,owner:from,target:to,ownerLife:from.life,targetLife:to.life,
    height:link.height/1000,forward:link.forward/1000,endHeight:link.endHeight/1000})
}

export function landThunder(g,s){
  const {u,v,roll,melee,enhanced,legacy,damage:power,bonus}=s
  if(s.direct)legacyLink(g,u,v,echo.directLink)
  const sameLife=u.hp&&u.life===s.sourceLife
  if(sameLife&&unit(v)&&(legacy||melee))resolve(u,legacy?2:1)
  const hp=v.hp,shield=shieldTotal(v,g.time)
  if(enhanced){
    if(!melee)recoverWave(g,u,s.recovery)
    else if(sameLife)restore(g,u,enhancedHeal(u))
    g.hurt(u,v,bonus,true,false,!melee,'Wish of the Living')
  }
  if(v.hp){
    if(enhanced&&!melee)g.hurt(u,v,power,false,false,true)
    else basicHit(g,u,v,roll,power,false,false,false)
  }
  if(v.hp<hp||shieldTotal(v,g.time)<shield){
    const prefix=legacy?'537-legacy-':'537-'
    contact(g,v,melee&&enhanced?'537-close-enhanced-hit':prefix+(melee?'close-hit':'hit'))
  }
  if(legacy&&!melee&&unit(v)){
    const seen=new Set([v])
    function chain(source){
      const next=echoTarget(g,u,source,seen)
      if(!next)return
      seen.add(next)
      legacyLink(g,source,next,echo.chainLink)
      g.hurt(u,next,echoDamage(power),false,false,true,'Millennium Echo')
      if(seen.size<echoLimit){
        // Expose only the current link. The next target is selected at
        // contact, and canceling this job also removes its forecast.
        const bounce=()=>chain(next)
        bounce.echo={shot:s,from:next,seen}
        g.later(u,echoDelay,bounce)
      }
    }
    chain(v)
  }
}


export function castDevara(g,u,i,{start,v,shift,hit,shield,color}){
  const t=g.time,rank=u.ranks[i]-1,magic=u.magic||0
  u.thunderCast={action:u.action,at:t,yaw:Math.atan2(v.x,v.y),legacy:u.legacyUntil>t}
  if(i<2){
    u.thunderHit=advanceTime(t,devaraActions.enhancedWindow/1000);u.thunderUntil=0;u.next=t
    u.range=thunderRange(u,t)
    const spec=shape(u.hero,i),power=thunderDamage(u,i)
    if(!i){
      const end=destination(start,shift(start,v,spec.reach))
      const length=dist(start,end)
      Object.assign(u.thunderCast,{origin:start,length})
      u.busy=t+dashDuration
      u.lightningDash={start,end,length,at:t,life:u.life,hit,power,seen:new Set(),dir:v}
      // Keep a larger shield left over from Millennium Echo.
      const left=u.shieldUntil>t?u.shield:0,until=u.shieldUntil
      const amount=thunderShield(u)
      if(amount>=left)u.thunderShieldSource=0
      shield(Math.max(left,amount),dashShield.duration/1000)
      if(left)u.shieldUntil=Math.max(u.shieldUntil,until)
    }else{
      g.judgments.push(prepareShot(g,{...start,v,u,start:t,legacy:u.thunderCast.legacy,
        contact:null,detonate:null,center:null,power,hit},judgmentRelease,judgmentRecovery))
      u.busy=u.shotReady
    }
    return
  }
  const landing=advanceTime(t,echoRise),recovery=advanceTime(t,echo.recovery/1000)
  u.rising=landing
  u.indomitable=Math.max(u.indomitable||0,u.rising)
  u.busy=recovery;u.landing=start
  const cast=u.thunderCast
  cast.struck=new Set()
  cast.fired=0
  cast.bolt=boltPower(rank,magic)
  cast.blast=landingPower(rank,magic)
  const bolt=()=>{
    cast.fired++
    const foe=nextBolt(g,u,cast.struck)
    if(!foe)return
    cast.struck.add(foe)
    g.effect('bolt',u,foe,color,.32)
    if(hit(foe,1,0,0,false,cast.bolt)){
      resolve(u,1)
      // An early bolt must not shorten a still-active dash shield.
      const until=u.shield?u.shieldUntil:0
      u.thunderShieldSource=2
      u.shield+=boltShield(rank,u)
      u.shieldUntil=Math.max(until,advanceTime(g.time,echo.shield.duration/1000))
    }
  }
  bolt.echoBolt=cast
  for(let j=0;j<boltCount;j++)g.later(u,boltDelay(j),bolt)
  const land=()=>{
    cast.struck.clear()
    const point=echoLanding(u)
    if(point!==u)Object.assign(u,point)
    u.legacyUntil=advanceTime(landing,echo.legacy/1000)
    u.shotReady=recovery
    g.effect('thunder',u,u,color,.45,echoRadius).echo=true
    for(const e of g.enemies(u,echoRadius))if(unit(e))hit(e,1,0,0,false,cast.blast)
  }
  land.echoBlast=cast
  g.later(u,echoRise,land)
}

// Thunderblaze sweeps from the previous foot position through the next.
// The last scan remains active even if terrain cut the movement short.
export function thunderFrames(t,d,from,wait=0,stun=0,stop){
  const [back,front,width]=thunderBox,frames=[]
  const count=Math.ceil((d.at+dashDuration-t)*tickRate-1e-8)
  for(let n=wait+1;n<=count;n++){
    const at=advanceTime(t,n/tickRate)
    if(stun>at||stop&&at>stop.at)break
    const age=at-d.at,to=dashTravel(d.length,age)
    const point=thunderPoint(d.start,d.end,d.length,age)
    frames.push({at,n,point,origin:d.start,v:d.dir,lo:from+back,hi:to+front,width})
    from=to
  }
  return frames
}

// An active dash can spend a spell shield before a queued hit.
export function thunderContact(g,u,v,points){
  const d=u.lightningDash
  if(!d||d.seen.has(v))return
  const frames=thunderFrames(g.time,d,dist(u,d.start),0,u.stun,thunderStop(g,u,d))
  const track=!points&&g.settings.leadAim&&projectileStride(g,u,v)
  const path=points||(track&&[null,...strideSamples(v,track,frames)])
  for(const {at,n,point,lo,hi,width} of frames){
    const target=strikeDash(v)||v.halberd?orderedStrikePoint(g,u,v,at):path?.[n]??v
    if(target&&!(v.untargetableUntil>at)&&inSweep(target,d.start,d.dir,lo,hi,width))
      return {at,u,power:d.power,spell:true,magic:true,attackPoint:point}
  }
}

export function advanceThunder(g,u){
  const dashState=u.lightningDash,{start,end,length,at,seen,hit,power,dir}=dashState
  if(!u.hp||u.stun>g.time){
    if(!open(u.x,u.y))Object.assign(u,dashState.safe??start)
    u.lightningDash=null
    return
  }
  const age=g.time-at
  const from=dist(u,start)
  const travel=dashTravel(length,age)
  thunderPoint(start,end,length,age,u)
  if(open(u.x,u.y))dashState.safe={x:u.x,y:u.y}
  const [back,front,width]=thunderBox
  sweep(g,u,start,dir,from+back,travel+front,width,seen,e=>hit(e,1,0,0,false,power))
  if(age+1e-8>=dashDuration){
    u.walkFrom=at+dashDuration
    u.lightningDash=null
  }
}

export function judgmentPreview(g,hidden){
  const {player:u,input}=g
  if(u.hero.id!==537||!u.hp||input.cancel||input.castError)return
  const spec=shape(u.hero,1),held=input.preview
  if(held?input.shape!==spec||!held.x&&!held.y:input.bufferedSkill?.i!==1)return
  const origin=thunderOrigin(g,u,previewWait(g,1))
  const release=lineRelease(g,hidden,1,spec,origin)
  if(!release)return
  const {target,portrait}=release
  const dir=g.settings.leadAim&&target?.hero&&!portrait?
    tapJudgment(g,u,target,release.dir,origin):release.dir
  const plan=judgmentPlan(g,u,dir,hidden,origin)
  if(!held||target)Object.assign(plan,{dir,spec})
  return plan
}

export function judgmentPush(u,e,heading){
  const d=dist(e,u)
  travel(e,d?{x:(e.x-u.x)/d,y:(e.y-u.y)/d}:heading,Math.max(1,4-d*.22))
}

// The collision path starts on the aim line. Blend the visual launch
// from the sampled hand even if a point-blank target slows the ball.
export function judgmentPoint(p,height){
  const {x,y,v,origin}=p
  if(!origin)return {x,y,height}
  const hand=judgmentOrigins[p.legacy?1:0]
  if(p.start==null){
    if(p.detonate)return {x,y,height}
    return launchPoint({x,y,dx:v.x,dy:v.y},hand,height,(x-origin.x)*v.x+(y-origin.y)*v.y)
  }
  const offset=(judgment.forward+judgment.speed*judgmentRelease)/1000
  const k=Math.min(1,(p.age-judgment.spawn)/150)
  const start=launchPoint({x:origin.x,y:origin.y,dx:v.x,dy:v.y},hand,height,0)
  return {x:x+(start.x-origin.x-offset*v.x)*(1-k),y:y+(start.y-origin.y-offset*v.y)*(1-k),
    height:height+(start.height-height)*(1-k)}
}

export function advanceJudgment(g,dt){
  if(g.judgments.length)g.judgments=g.judgments.filter(p=>{
    if(p.u.life!==p.sourceLife){
      if(p.warning)g.warnings=g.warnings.filter(w=>w!==p.warning)
      return false
    }
    let elapsed=dt
    if(p.drawing){
      elapsed=releaseShot(g,p,dt)
      if(elapsed===null)return false
      if(p.drawing)return true
      p.origin={x:p.x,y:p.y}
    }
    judgmentStep(g,p,elapsed)
    if(!p.detonate)return true
    if(!p.warning){
      const first=judgment.contacts[0]
      if(p.contact!=null&&p.contact<=first.end+1e-6&&p.u.thunderCast?.at===p.start)
        p.u.thunderCast={...p.u.thunderCast,follow:first.end/1000}
      if(g.time+1e-8<p.detonate)p.warning=g.warn(p.u,p.center,judgmentRadius,p.detonate-g.time,'judgment')
    }
    if(g.time+1e-8<p.detonate)return true
    if(p.warning&&p.warning.at>g.time)p.warning.at=g.time
    Object.assign(p,p.center)
    g.cue(p,p.legacy?'537-legacy-blast':'537-blast')
    g.effect('thunder',p,p,'#8fdaff',.7,judgmentRadius).judgment=true
    for(const e of g.enemies(p.u,judgmentRadius,p)){
      if(!unit(e)||!p.hit(e,1,judgmentStun,0,false,p.power)||!e.hp||e.indomitable>g.time)continue
      judgmentPush(p.u,e,p.v)
    }
    return false
  })
  // Projectile release and landing can precede the end of the cast.
  // Unlock before resolving a queued command, even on a fractional tick.
  for(const u of g.heroes)if(u.hero.id===537&&u.shotReady)finishDraw(u,g.time)
}
