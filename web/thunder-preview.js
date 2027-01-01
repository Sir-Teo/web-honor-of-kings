import {boltSpeed,punchReach,echoDelay,echoLimit,echoTarget,thunderSlices,thunderTargets} from './devara.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {arenaRadius,halberdInterrupt,halberdPoint,halberdPosition,takeoffTick} from './lu-bu.js'
import {coversStrike,strikeRange} from './strike-shapes.js'
import {nimbusLanding,recallTick} from './wukong.js'
import {maxStrideSpeed} from './stride.js'
import {skillMotion} from './support-motion.js'
import {strikeDash} from './strike-motion.js'
import {dist} from './kits.js'

// The locked bolt steers every tick. A moving primary changes both
// the first bounce's center and the time at which it chooses a target.
export function thunderArrival(g,u,v,release,point){
  // The homing bolt loses its lock on takeoff. Its independent
  // wave can still hit other units along the original heading.
  const lift=takeoffTick(v,g.time)
  const bolt={x:u.x,y:u.y}
  let at=impactTime(g.time,release-g.time)
  const limit=v.nimbus?recallTick(v,g.time):at+dist(u,point(v,at))/(boltSpeed-maxStrideSpeed)+2/tickRate
  for(;at<=limit&&at<lift;at=advanceTime(at,1/tickRate)){
    const p=v.halberd?v:point(v,at),d=dist(bolt,p)
    const step=boltSpeed*Math.min(1/tickRate,Math.max(0,at-release))
    if(d<=step+1e-8)return at
    bolt.x+=(p.x-bolt.x)*step/d
    bolt.y+=(p.y-bolt.y)*step/d
  }
}

// Match.tick releases Devara's basic before Lu Bu's knockup. Only
// an earlier landing can cancel the windup, never an airborne bolt.
export function thunderInterrupt(g,u,plan,hidden,viewer=u.team){
  const last=advanceTime(impactTime(plan.t,plan.release),-1/tickRate)
  if(last<=g.time)return
  for(const e of g.heroes){
    if(!e.halberd||!e.hp||e.team===u.team||e.retired||(hidden?hidden.has(e):g.concealed(e,viewer)))continue
    const hit=halberdInterrupt(g,u,e,last)
    if(hit&&dist(u,hit.center)<=arenaRadius+1e-8)return e
  }
}

// The fist releases before this tick's leap movement. A locked target
// can still be close enough to trigger the sweep while dodging its own
// damage. Bystanders must actually be targetable on the contact tick.
export function punchContacts(g,u,v,plan,{hidden,point,clock=g,viewer=u.team}={}){
  const at=impactTime(plan.t,plan.release)
  const interrupted=thunderInterrupt(clock,u,plan,hidden,viewer)
  if(interrupted)return {at,interrupted,targets:[]}
  if(!halberdPoint(v,plan.t))return
  const position=e=>e.halberd?halberdPoint(e,at):point?point(e,at):e
  const lock=position(v)??halberdPosition(v,advanceTime(at,-1/tickRate))
  if(dist(u,lock)>punchReach(plan.enhanced))return
  const lost=!halberdPoint(v,at)||v.untargetableUntil>at
  const targets=[]
  if(v.kind==='tower'||v.kind==='base')return {at,targets,position,lost}
  const range=point?Infinity:strikeRange(plan)+1e-8
  for(const e of thunderTargets(g,u,u,range,at)){
    if(e===v||(hidden?hidden.has(e):g.concealed(e,viewer)))continue
    if(coversStrike(plan,u,plan.dir,position(e)))targets.push(e)
  }
  return {at,targets,position,lost}
}

export function punchPreview(g,u,v,plan,hidden,point){
  const contact=punchContacts(g,u,v,plan,{hidden,point})
  if(!contact){
    if(!point||v.halberd||!(strikeDash(v)||skillMotion(v,g.time)))return
    const p=point(v,impactTime(plan.t,plan.release))
    return {plan,targets:[],trails:[{target:v,p,inside:false}],lost:true,description:v.hero.name+' dodges punch'}
  }
  const {targets,position,lost,interrupted}=contact
  const trails=[],landings=new Map()
  const notes=interrupted?[interrupted.hero.name+' interrupts attack']:lost?[v.hero.name+' dodges punch']:[]
  for(const target of targets){
    if(!target.hero)continue
    const p=position(target)
    if(p!==target)trails.push({target,p,inside:true})
    if(target.halberd&&p!==target)landings.set(target,p)
    notes.push(target.hero.name+' · Punch'+(landings.has(target)?' on landing':''))
  }
  return {plan,targets,trails,landings,lost,interrupted,description:notes.join(' · ')||undefined}
}

// Each bounce chooses its target on contact. At equal times the queue
// runs first, then wave slices, then the bolt that starts the chain.
export function thunderHits(g,u,v,plan,hidden,forecast,interrupted=thunderInterrupt(forecast?.clock??g,u,plan,hidden)){
  if(interrupted)return []
  const {dir,t,release,legacy,wave}=plan,hits=[]
  const {point,clock=g}=forecast??{}
  const visible=e=>!(hidden?hidden.has(e):g.concealed(e,u.team))
  const riders=point&&g.heroes.some(e=>e.nimbus&&e.team!==u.team&&e.hp&&visible(e))
  // A dash can cross the whole wave between samples. Test its actual
  // position even when the starting point lies outside walking range.
  const dashing=point&&g.heroes.some(e=>e.team!==u.team&&e.hp&&(strikeDash(e)||skillMotion(e,clock.time))&&visible(e))
  const margin=at=>riders||dashing?Infinity:point?maxStrideSpeed*(at-clock.time):0
  const landed=riders?new Map():null
  const position=(e,at)=>e.halberd?halberdPoint(e,at):landed?.get(e)??(point?point(e,at):e)
  function ground(e,at,magic){
    if(!landed||!e.nimbus||landed.has(e)||e.invulnerable>at||!magic&&e.immune>at||
       e.teleportGuards||g.practice?.guard.has(e))return
    landed.set(e,nimbusLanding(clock,e,at))
  }
  function record(target,at,source,magic=false){
    const hit={target,at:[at],source,magic}
    // Tower focus checks the airborne center before damage interrupts
    // recall. Subsequent hits see the rider on the last safe tile.
    if(target.halberd||landed&&target.nimbus)hit.position=position(target,at)
    hits.push(hit)
    ground(target,at,magic)
  }
  const chain=new Set([v])
  let from=v,next=legacy?(forecast?forecast.main:plan.main):null
  if(next!=null&&next>=takeoffTick(v,clock.time))next=null
  function bounce(){
    if(from===v)ground(v,next,!!wave)
    const target=echoTarget(g,u,from,chain,visible,point&&(e=>position(e,next)),margin(next),next)
    if(!target){next=null;return}
    record(target,next,'Echo')
    chain.add(target)
    from=target
    next=chain.size<echoLimit?impactTime(next,echoDelay):null
  }
  if(wave){
    const seen=new Set([v])
    let last=0
    for(let n=Math.ceil((release+wave.launch/1000)*tickRate-1e-8);last+1e-6<wave.end;n++){
      const at=advanceTime(t,n/tickRate),age=(at-(t+release))*1000
      while(next!=null&&(next<at||next===at&&from!==v))bounce()
      thunderSlices(wave,last,age,(lo,hi,width)=>{
        const area={lo,hi,width}
        for(const e of thunderTargets(g,u,u,strikeRange(area)+1e-8+margin(at),at)){
          if(seen.has(e)||!visible(e))continue
          if(!coversStrike(area,u,dir,position(e,at)))continue
          seen.add(e)
          record(e,at,'Wave',true)
        }
      })
      last=age
    }
  }
  while(next!=null)bounce()
  return hits
}

export function thunderPreview(g,u,v,plan,hidden,point){
  const forecast=point&&{point,main:plan.legacy&&plan.wave?thunderArrival(g,u,v,plan.t+plan.release,point):plan.main}
  const interrupted=thunderInterrupt(g,u,plan,hidden)??false
  const hits=thunderHits(g,u,v,plan,hidden,forecast,interrupted)
  const wave=new Set(),targets=new Set(),chain=[],trails=[],landings=new Map()
  for(const {target,source} of hits){
    targets.add(target)
    if(source==='Wave')wave.add(target)
  }
  for(const {target,source,position} of hits){
    if(source==='Echo'){
      if(!chain.length)chain.push({target:v,step:1})
      const n=chain.length+1
      const step=wave.has(target)?n+' · Wave':n
      const landing=target.halberd&&position!==target
      // The shared bounce guide labels the landing from its position.
      chain.push(landing?{target,step,position}:{target,step})
    }
  }
  // One marker per hero at the first contact, even on a double hit.
  const marked=new Set()
  for(const {target,at,position} of hits){
    if(!target.hero||marked.has(target))continue
    marked.add(target)
    const p=target.halberd?position:point?point(target,at[0]):target
    if(p!==target)trails.push({target,p,inside:true})
    if(target.halberd&&p!==target)landings.set(target,p)
  }
  const main=forecast?forecast.main:plan.main
  const lost=!interrupted&&v.halberd&&(main==null||main>=takeoffTick(v,g.time))
  const notes=interrupted?[interrupted.hero.name+' interrupts attack']:lost?[v.hero.name+' dodges bolt']:[]
  for(const e of marked){
    const link=chain.findIndex(b=>b.target===e)
    const effects=[]
    if(wave.has(e))effects.push('Wave')
    if(link>0)effects.push('Echo '+(link+1))
    notes.push(e.hero.name+' · '+effects.join(' and ')+(landings.has(e)?' on landing':''))
  }
  return {plan,targets:[...targets],chain,trails,landings,lost,interrupted,description:notes.join(' · ')||undefined}
}
