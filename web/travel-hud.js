import {incomingHits,projectSequence} from './team-aid.js'
import {secondsLeft,impactCountdown} from './match-clock.js'
import {portalProgress,travelArrow} from './portal.js'
import {channelForecast} from './portal-preview.js'
import {laneNames} from './shadow.js'

// Ordinary hits interrupt a lane portal through a shield. Teleport can
// continue under fire, unless the hit kills or disables the caster.
function travelThreat(g,p,c,spell){
  if(g.settings.shotWarnings===false||p.teleportGuards||g.practice?.guard.has(p))return
  const arrow=travelArrow(g,p,c.end)
  const hits=incomingHits(g,p,true)?.filter(hit=>hit.at<=c.end+1e-8)
  if(hits?.length)for(const {hit,blocked,hp,freeze,cleansed} of projectSequence(g,p,hits)){
    const {at}=hit
    if(arrow&&arrow<at)break
    if(blocked)continue
    if(hp<=0)return {at,reason:'Lethal'}
    if(!spell&&hit.power>0&&(hit.magic||hit.pure||!(p.immune>at)))return {at,reason:hit.crimson?'Burn':'Hit'}
    if(!(p.indomitable>at)){
      if(!cleansed&&(hit.stun||freeze))return {at,reason:'Stun'}
      if(spell&&hit.silence)return {at,reason:'Silence'}
    }
  }
  // The projectile itself can be visible even with its shooter in fog.
  if(arrow)return {at:arrow,reason:'Stun'}
}

function destination(v){
  if(v.kind==='base')return 'Home'
  const kind=v.kind==='tower'?(v.hp?'tower':'ruins'):'minion'
  return [laneNames[v.lane],kind].filter(Boolean).join(' ')
}

export function travelReadout(g){
  const p=g.player,t=g.time
  if(!p.hp||g.replay||g.botPlayer||g.winner!=null||p.recall)return
  const c=p.teleport||(g.portal.channel?.u===p&&g.portal.channel)
  if(c){
    const spell=c===p.teleport,verb=spell?'Teleport':'Portal'
    const left=impactCountdown(c.end,t)
    let hit=travelThreat(g,p,c,spell)
    if(!spell&&g.settings.shotWarnings!==false){
      const plan=channelForecast(g)
      if(plan?.lostAt&&!plan.closes&&(!hit||plan.lostAt<hit.at))hit={at:plan.lostAt,reason:plan.lethalBurn?'Minion burns':(plan.lostKind||'Minion')+' falls'}
    }
    const closing=!spell&&Math.min(g.sprite.deadUntil,600)
    const warning=closing&&closing<=c.end&&(!hit||closing<hit.at)?'Closes in '+impactCountdown(closing,t):
      hit&&hit.reason+' in '+impactCountdown(hit.at,t)
    return {state:warning?'danger':'active',progress:portalProgress(c,t),
      text:verb+' · '+(warning?left+' · '+warning:destination(c.v)+' · '+left)}
  }
  const hint=g.travelHint
  if(hint?.until>t&&hint.life===p.life){
    const left=hint.spell&&secondsLeft(p.commonReady,t)
    const text=(hint.spell?'Teleport':'Portal')+' · '+hint.reason+(left?' · '+left+'s left':'')
    return {state:'broken',text}
  }
}
