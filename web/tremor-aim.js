import {contacts,steeringTime,tremorRadius,tremorCenter} from './lian-po-timing.js'
import {tremorPath,tremorPower} from './lian-po.js'
import {halberdPosition} from './lu-bu.js'
import {ramFrames,ramHit,ramMotion,lianContacts} from './lian-po-release.js'
import {advanceTime,impactTime,impactCountdown,tickRate} from './match-clock.js'
import {projectileStride} from './stride.js'
import {travel} from './nav.js'
import {controlDuration} from './boots.js'
import {projectSequence} from './team-aid.js'
import {enemyDistance} from './targeting.js'
import {dist} from './kits.js'

const dt=1/tickRate

// Stop the last visible stride during a launch. Resolve an earlier Ram
// in the same defensive sequence so it can consume Shroud or a shield.
function forecast(g,v,plan,frames){
  const {player:u,time:t}=g,{center,at,index,rank,ticks}=plan
  const motion=ramMotion(g,v,frames)
  const track=!motion&&g.settings.leadAim&&projectileStride(g,u,v)
  const point=motion?motion.point(at):{x:v.x,y:v.y},move=track&&{x:track.dx,y:track.dy}
  if(!point)return {dodge:dist(v,center)<=tremorRadius||dist(halberdPosition(v,at),center)<=tremorRadius}
  let stop=0,ram=motion?.hit
  let checking=!motion&&frames&&!u.sweepDash.seen.has(v)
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
  const trail=(track||motion&&point!==v)&&(gap>=0||dist(v,center)<=tremorRadius)&&{target:v,p:point,inside:gap>=0}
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
  const center=preview?preview.goal:tremorPath(g,u,frames,flash)(at)
  const plan={at,center,ticks,index,rank:state.rank}
  const targets=[],trails=[],dodges=[]
  for(const v of g.heroes){
    if(!v.hp||v.retired||v.team===u.team||hidden.has(v))continue
    const {trail,contact,dodge}=forecast(g,v,plan,frames)
    if(dodge)dodges.push(v)
    if(trail)trails.push(trail)
    if(contact)targets.push(contact)
  }
  const steer=!preview&&!u.sweepDash&&steeringTime(t+dt-state.start,dt)>1e-8
  const action=steer?'Steer':index===2?'Launch':'Slam'
  const hint=action+' '+(index+1)+'/3 · '+impactCountdown(at,t)
  const description=[hint,...targets.map(h=>h.target.hero.name+' · '+h.label)].join(' · ')
  return lianContacts({...plan,contacts:targets,trails,dodges,hint,description,steer},center,tremorRadius)
}
