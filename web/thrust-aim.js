import {skillCost} from './skill-mana.js'
import {shape} from './aim.js'
import {queuedHeading} from './dash.js'
import {steerBefore} from './ground-steering.js'
import {halberdLandingPoint,slashArea,slashDamage,soulArea,souleaterBox} from './lu-bu.js'
import {advanceTime,impactCountdown,tickRate} from './match-clock.js'
import {skillDelay} from './skill-buffer.js'
import {skillDamage} from './skill-damage.js'
import {strikeCaption,strikePreview,strikeLaunch,tapThrust,thrustFrame,soulFrame,strikeAim} from './strike-aim.js'
import {projectSequence} from './team-aid.js'

export function soulGuide(g,hidden){
  const {player:u,input:i,time:t}=g
  const q=!i.preview&&i.bufferedSkill?.i===1&&i.bufferedSkill
  if(u.hero.id!==123||!q&&(!i.preview||i.shape!==souleaterBox)||i.cancel||i.castError||
    !u.hp||g.botPlayer||g.replay||g.winner!=null||u.recall||u.teleport||
    !u.ranks[1]||u.cd[1]>t||u.mana<skillCost(u,1))return
  const delay=skillDelay(g,1)
  if(delay&&(!delay.queue||!delay.ticks))return
  const frame=soulFrame(g,(delay?.ticks??0)/tickRate)
  const {origin,predict,at}=frame
  if(q&&q.until<at-1e-8)return
  const focus=q&&(q.portrait??q.lock?.target)
  if(focus?.hero&&predict&&!predict(focus))return
  const aim=q?queuedHeading(g,q,origin,predict):{dir:i.preview,target:i.castTarget}
  if(!aim)return
  if(q&&aim.target?.hero&&!q.portrait&&!q.lock?.target?.hero&&g.settings.groupAim)
    aim.dir=strikeAim(g,u,soulArea,aim.target,aim.dir,predict,frame)??aim.dir
  const launch=strikeLaunch(g,hidden,at,time=>steerBefore(g,u,time))
  if(launch)return {...aim,origin:launch.point,queued:!!q,targets:[],trails:[],souls:0,shield:0,
    interrupted:launch,label:launch.target.hero.name+' interrupts Souleater'}
  const view=strikePreview(g,soulArea,aim.dir,e=>hidden.has(e),origin,frame)
  const {souls,shield}=view
  const label=souls?souls+(souls===1?' soul':' souls')+' · '+Math.round(shield)+' shield':
    view.dodge?view.dodge.hero.name+' dodges':'No soul target'
  return {...view,...aim,origin,queued:!!q,label}
}

function thrustPlan(g,blink){
  const {player:u,input:i,time:t}=g,spec=shape(u.hero,0)
  const held=i.preview&&i.shape===spec
  const q=!i.preview&&i.bufferedSkill?.i===0&&i.bufferedSkill
  if(held||q){
    if(!u.ranks[0]||u.cd[0]>t||u.mana<skillCost(u,0)||u.teleport||u.recall)return
    const delay=skillDelay(g,0)
    if(delay&&(!delay.queue||!delay.ticks))return
    const wait=(delay?.ticks??0)/tickRate
    if(q&&q.until<advanceTime(t,wait)-1e-8)return
    const frame=thrustFrame(g,wait)
    const aim=q?queuedHeading(g,q,frame.releaseOrigin,frame.releasePoint):{dir:i.preview,target:i.castTarget}
    if(!aim)return
    const locked=q?.lock?.target===aim.target
    if(q&&aim.target?.hero&&!q.portrait&&(g.settings.leadAim||g.settings.groupAim&&!locked))
      aim.dir=tapThrust(g,aim.target,aim.dir,locked,frame)??aim.dir
    const power=slashDamage(u.ranks[0]-1,u.bonus?.attack||0)
    return {spec,slot:0,frame,held,queued:!!q,wait,power,...aim}
  }
  const live=u.halberdSlash
  if(!live||live.sweep||!blink&&(i.preview||i.aiming||i.bufferedSkill))return
  // Flash changes the swing's center, never its heading or its deadline.
  return {spec,slot:blink?3:0,frame:thrustFrame(g,0,blink,live),dir:live.dir,power:live.power}
}

export function thrustGuide(g,hidden,blink){
  const {player:u,input:i}=g
  if(!u.hp||g.botPlayer||g.replay||g.winner!=null||i.cancel||i.castError)return
  const plan=thrustPlan(g,blink)
  if(!plan)return
  const {dir,power,frame,target,wait=0}=plan,{at}=frame
  const release=advanceTime(g.time,wait)
  const launch=strikeLaunch(g,hidden,at,time=>time<=release?steerBefore(g,u,time):
    thrustFrame(g,wait,blink,{at:time}).origin)
  if(launch&&launch.at<=release){
    const hint=launch.target.hero.name+' interrupts Thrust'
    return {plan,hint,description:hint,contacts:new Map(),trails:[],interrupted:launch}
  }
  if(launch)frame.origin=launch.point
  const {origin}=frame
  const {targets,trails,dodge}=strikePreview(g,slashArea,dir,e=>hidden.has(e),origin,frame)
  const contacts=new Map()
  // A visible hero contact enchants the halberd before damage. Physical
  // immunity and magic-only shields cannot absorb the resulting true hit.
  for(const e of targets){
    const guard=e.teleportGuards||g.practice?.guard.has(e)
    const hit={u,at,slot:0,spell:true,pure:true,power:guard?0:power,attackPoint:origin}
    const result=skillDamage(g,e,projectSequence(g,e,[hit]),0,guard)
    if(!result)continue
    const primary=e===target
    const color=!result.remaining?'#ffab98':primary?'#ffda72':'#9ffff7'
    const landing=halberdLandingPoint(e,at)
    contacts.set(e,{...result,target:e,primary,landing,label:(landing?'Landing · ':'')+result.outcome,color})
  }
  const count=contacts.size
  const hint=count?'Thrust in '+impactCountdown(at,g.time)+(count>1?' · '+count+' heroes':''):dodge?dodge.hero.name+' dodges':'No visible hero hit'
  const details=[...contacts.values()].map(b=>b.target.hero.name+' · '+b.label)
  return strikeCaption({plan,contacts,trails,hint,description:[hint,...details].join(' · ')})
}
