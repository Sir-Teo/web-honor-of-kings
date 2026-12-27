import {swingThreat} from './melee-threats.js'
import {steerBefore} from './ground-danger.js'
import {impactTime,tickRate} from './match-clock.js'
import {marchPreview} from './march-preview.js'
import {dist} from './kits.js'
import {laneRadius,vanguardSpeed} from './waves.js'
import {flightSpeed} from './shadow.js'

// Follow the whole visible group. Which soldier is in the box changes
// Kaizer's isolation bonus and the order of critical strikes. Contact
// precedes walking on its own tick. In playerActions or a bot decision
// this tick's walk is still pending.
function contactScene(g,s,at,lead,origin){
  const end=Math.round((at-g.time)*tickRate)
  const seconds=(end-lead)/tickRate
  const {u}=s
  if(seconds<=0)return {scene:g}
  const subjects=g.units.filter(v=>v.kind==='minion'&&v.team!==u.team&&v.hp&&v.lane!=null&&
    (v.speed||v.flight||v.squad)&&dist(v,origin)<=laneRadius+seconds*(v.flight?flightSpeed:vanguardSpeed)&&!g.concealed(v,u.team))
  if(!subjects.length)return {scene:g}
  const {copies,originals,step}=marchPreview(g,subjects,u.team,end-lead)
  for(let i=lead;i<end;i++)step(i)
  const scene=Object.create(g)
  const project=v=>copies.get(v)??v
  scene.units=g.units.map(project)
  scene.concealed=(v,team)=>g.concealed(originals.get(v)??v,team)
  return {scene,project}
}

export function laneSwing(g,m,s,add,previews){
  const {u,v}=s
  if(s.done||m.teleportGuards||g.practice?.guard.has(m)||!u.hp||u.stun>g.time||
     v!==m&&s.arcYaw==null&&!s.hammer||g.concealed(v,u.team)||g.concealed(m,u.team))return
  const lead=g.laneCount>=0?0:1
  const at=impactTime(g.time,s.meleeAt-g.time)
  const origin=u.tempestDash?.to??u.chargeDash?.to??u.staffDash?.to??u
  if(dist(m,origin)>laneRadius+(at-g.time)*flightSpeed)return
  let frame=previews?.get(s)
  if(!frame){
    frame=contactScene(g,s,at,lead,origin)
    if(u===g.player&&u.hero.id===538)frame.walk=steerBefore(g,u,at)
    previews?.set(s,frame)
  }
  const {scene,project,walk}=frame
  swingThreat(scene,m,s,add,project?.(m)??m,u.team,{lock:project?.(v),walk})
}
