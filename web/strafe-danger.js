import {barrageShape,canStrafe,strafePath,strafeDistance,strafeCovers,strafeContact,strafePower} from './luban.js'
import {advanceTime,tickRate} from './match-clock.js'
import {advanceNimbus,copyNimbus,endRecall,recallTick} from './wukong.js'
import {inSight} from './vision.js'
import {reacted} from './difficulty.js'
import {blastMotion} from './river-motion.js'
import {combatSpeed,defenseMotion} from './homing-arrival.js'
import {swingThreat} from './melee-threats.js'
import {halberdPoint} from './lu-bu.js'

// Displacement resolves before Strafe and Garuda's arrows. A held
// stick may resume after landing, at combat speed after a hit.
export function sweepMotion(g,u,fightAt){
  // An empowered swing can land after its dash ends. If it connects,
  // even a shielded hit removes rested speed before the next step.
  let swing
  if(u===g.player&&u.swingMotion?.melee&&u.swingMotion.contact>g.time&&
    (g.input.move.x||g.input.move.y)&&combatSpeed(u,g.time)){
    for(const s of g.shots)if(s.u===u&&s.v&&s.meleeAt===u.swingMotion.contact&&(s.valiant||s.empowered)){
      const v=s.v
      if(v.teleportGuards||g.practice?.guard.has(v))continue
      swingThreat(g,v,s,({at})=>{
        if(!(v.immune>at||v.invulnerable>at))swing=at
      },v,u.team)
    }
    if(swing!=null&&(fightAt==null||swing<fightAt))fightAt=swing
  }
  const path=u.halberd?at=>halberdPoint(u,at):
    blastMotion(g,u,false,fightAt)||swing!=null&&defenseMotion(g,u,fightAt)
  if(!path)return
  // A Burst tests many rays against the same pre-walk pose.
  const points=new Map()
  return at=>{
    if(!points.has(at))points.set(at,path(at))
    return points.get(at)
  }
}

const {travelLimit,velocity,front,back}=strafePath
const {reach,width}=barrageShape

// The windup is visible as a fixed firing lane. Once launched, the
// round itself can be visible even if the shooter disappears.
export function strafeFlights(g,u,point,dt,flights){
  const first=flights.length
  for(const p of g.strafes)add(p)
  for(const job of g.queue){
    const p=job.fn.strafe
    if(p&&job.life===p.u.life&&p.u.swingMotion?.lane===p.lane&&canStrafe(p.u,g.time)&&
      !g.concealed(p.u,u.team))add(p)
  }
  if(u.nimbus&&point===u&&dt==null&&flights.length>first)traceRide(g,u,flights.slice(first))
  function add(p){
    const f=strafeFlight(g,u,p,point,dt)
    if(f)flights.push(f)
  }
}

export function strafeFlight(g,u,p,point,dt){
  if(p.u.team===u.team||p.u.retired||p.seen.has(u))return
  const {start,v,distance}=p
  const origin={x:start.x+distance*v.x,y:start.y+distance*v.y}
  if(!inSight(g,origin,u.team,u)||dt!=null&&!reacted(g,u,p.lane,dt))return
  const x=point.x-origin.x,y=point.y-origin.y
  const along=x*v.x+y*v.y,side=y*v.x-x*v.y
  const startTick=Math.max(1,Math.ceil((p.release-g.time-1e-8)*tickRate))
  const ticks=Math.max(startTick,Math.ceil((p.release+travelLimit/velocity-g.time)*tickRate-1e-8))
  return {p,v,origin,kind:'strafe',along,side,width,front,back:-back,end:reach-distance,
    ticks,startTick}
}
// At higher attack speeds release often falls between ticks. The first
// sweep includes exactly that fraction of flight, even on the last round.
export function strafeAt(g,u,f,{v,travel,limit,pad=0,walk}={}){
  const {along,side,p,ticks,startTick}=f
  const forward=v?v.x*p.v.x+v.y*p.v.y:0,lateral=v?v.y*p.v.x-v.x*p.v.y:0
  let from=p.distance
  for(let i=startTick;i<=ticks;i++){
    const at=advanceTime(g.time,i/tickRate)
    const to=strafeDistance(p,at),d=v?Math.min(limit,travel[i]):0
    let x=along+p.distance+d*forward,y=side+d*lateral
    if(walk){
      const point=walk(at)
      if(!point){from=to;continue}
      const dx=point.x-p.start.x,dy=point.y-p.start.y
      x=dx*p.v.x+dy*p.v.y
      y=dy*p.v.x-dx*p.v.y
    }
    if(strafeCovers(x,y,from,to,pad)&&!(u.untargetableUntil>at))return at
    from=to
  }
}

// Rounds sweep before movement, including the tick a rider reaches
// the fountain. A shielded hit still returns the rider to open ground.
// Resolve subsequent rounds there, even on the same tick.
function traceRide(g,u,rounds){
  const rider={x:u.x,y:u.y},until=recallTick(u,g.time)
  copyNimbus(rider,u)
  const shots=rounds.map(f=>({f,shot:{...f.p}}))
  for(let n=1;shots.length;n++){
    const at=advanceTime(g.time,n/tickRate)
    if(rider.nimbus&&at>until)break
    let keep=0
    for(const entry of shots){
      const {f,shot}=entry
      if(n>=f.startTick){
        const distance=strafeDistance(shot,at)
        if(!(u.untargetableUntil>at)&&strafeContact(shot,rider,distance)!=null){
          f.ride={at,route:{x:rider.x,y:rider.y}}
          if(rider.nimbus&&!(u.invulnerable>at||u.immune>at))endRecall(rider)
          continue
        }
        shot.distance=distance
      }
      if(n<f.ticks)shots[keep++]=entry
    }
    shots.length=keep
    if(rider.nimbus)advanceNimbus(rider,at)
  }
}

// The visible windup helps with dodging. Only a released round
// survives a cancelled attack and belongs in the damage forecast.
export function strafeThreats(g,u,add,walk){
  walk||=sweepMotion(g,u)
  const ride=u.nimbus&&!walk
  const rounds=[]
  for(const p of g.strafes){
    if(g.concealed(p.u,u.team))continue
    const f=strafeFlight(g,u,p,u)
    if(f)rounds.push(f)
  }
  if(ride&&rounds.length)traceRide(g,u,rounds)
  for(const f of rounds){
    const at=ride?f.ride?.at:strafeAt(g,u,f,{walk})
    if(at==null)continue
    const {p}=f
    add({at,u:p.u,power:strafePower(p,u),magic:false,spell:false,slot:null,shot:p,source:p})
  }
}
