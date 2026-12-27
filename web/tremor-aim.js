import {contacts,steeringTime,tremorRadius,tremorCenter} from './lian-po-timing.js'
import {tremorStep,tremorPower} from './lian-po.js'
import {ramFrames,ramHit} from './lian-po-release.js'
import {advanceTime,impactTime,impactCountdown,tickRate} from './match-clock.js'
import {projectileStride} from './stride.js'
import {travel} from './nav.js'
import {controlDuration} from './boots.js'
import {projectSequence} from './team-aid.js'
import {enemyDistance} from './targeting.js'
import {dist} from './kits.js'

const dt=1/tickRate

// Ram owns the position until its final step. The fist can still land
// midway through the sweep. Keep the original cast clock in both cases.
function nextCenter(g,frames,ticks,flash){
  const {player:u,input,time:t}=g
  const pose=Object.assign(Object.create(u),{x:u.x,y:u.y,tremor:{...u.tremor}})
  if(flash){pose.x=flash.x;pose.y=flash.y}
  for(let n=1;n<=ticks;n++){
    const f=frames?.[n]
    if(f){
      pose.x=f.p.x
      pose.y=f.p.y
      if(f.at+1e-8<u.sweepDash.end)continue
      pose.walkFrom=u.sweepDash.end
    }
    tremorStep(g,pose,advanceTime(t,n*dt),dt,input.move)
  }
  return {x:pose.x,y:pose.y}
}

// Stop the last visible stride during a launch. Resolve an earlier Ram
// in the same defensive sequence so it can consume Shroud or a shield.
function forecast(g,v,plan,frames){
  const {player:u,time:t}=g,{center,at,index,rank,ticks}=plan
  const track=g.settings.leadAim&&projectileStride(g,u,v)
  const point={x:v.x,y:v.y},move=track&&{x:track.dx,y:track.dy}
  let stop=0,ram
  let checking=frames&&!u.sweepDash.seen.has(v)
  for(let n=1;n<=ticks&&(track||checking);n++){
    const hit=checking&&ramHit(u,v,frames[n],point)
    if(hit){
      ram=hit
      checking=false
      const [event]=projectSequence(g,v,[ram])
      if(event&&!event.blocked&&!event.controlImmune)stop=ram.at+.5*controlDuration(v,ram.at)
    }
    if(track&&n<ticks&&advanceTime(t,n*dt)>=stop)travel(point,move,track.speed*dt)
  }
  const gap=enemyDistance(u,v,center,tremorRadius,at,point)
  const trail=track&&(gap>=0||dist(v,center)<=tremorRadius)&&{target:v,p:point,inside:gap>=0}
  if(gap<0)return {trail}
  const inner=gap<=tremorCenter+1e-8
  const hit={u,at,slot:2,spell:true,stun:index===2,power:tremorPower(u,v,rank,index,gap),attackPoint:center}
  const event=projectSequence(g,v,ram?[ram,hit]:[hit]).find(e=>e.hit===hit)
  if(!event||event.blocked==='Recall')return {}
  const guard=g.practice?.guard.has(v)||v.teleportGuards
  const blocked=guard?'Guarded':event.blocked||(v.immune>at?'Immune':null)
  const launch=hit.stun&&!event.blocked&&!event.controlImmune&&!guard
  const band=inner?'Center':'Edge'
  const result=blocked||(event.hpLoss?'−'+Math.round(event.hpLoss)+' HP':'Shielded')
  const label=(launch?'Launch':band)+' · '+result
  const color=blocked?'#b5d9ec':inner?'#ffda72':'#9ffff7'
  return {trail,contact:{target:v,point,label,color,launch,inner,loss:blocked?0:event.hpLoss}}
}

export function tremorGuide(g,hidden,preview,flash){
  const {player:u,time:t,input}=g,state=preview??u.tremor
  if(!state||!u.hp||g.replay||g.botPlayer||g.winner!=null||input.cancel||input.castError||
    !preview&&!flash&&(input.preview||input.aiming||input.bufferedSkill))return
  const index=state.stage??0
  const at=impactTime(t,state.start+contacts[index]-t)
  const ticks=Math.round((at-t)*tickRate),frames=ramFrames(g,ticks)
  const center=preview?preview.goal:nextCenter(g,frames,ticks,flash)
  const plan={at,center,ticks,index,rank:state.rank}
  const targets=[],trails=[]
  for(const v of g.heroes){
    if(!v.hp||v.retired||v.team===u.team||hidden.has(v))continue
    const {trail,contact}=forecast(g,v,plan,frames)
    if(trail)trails.push(trail)
    if(contact)targets.push(contact)
  }
  const steer=!preview&&!u.sweepDash&&steeringTime(t+dt-state.start,dt)>1e-8
  const action=steer?'Steer':index===2?'Launch':'Slam'
  const hint=action+' '+(index+1)+'/3 · '+impactCountdown(at,t)
  const description=[hint,...targets.map(h=>h.target.hero.name+' · '+h.label)].join(' · ')
  return {...plan,contacts:targets,trails,hint,description,steer}
}
