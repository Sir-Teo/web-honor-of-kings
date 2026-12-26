import {canUseCommon} from './common.js'
import {controlStatus} from './control.js'
import {impactCountdown,tenthsLeft} from './match-clock.js'
import {purifyForecast} from './purify-forecast.js'
import {enemyDistance} from './targeting.js'
import {projectHits} from './team-aid.js'
import {slowed,clearSlows} from './traits.js'
import {clearControl} from './kits.js'
import {curtainReady} from './weapons.js'
import {sanctuaryReady} from './sanctuary.js'

export const controlEnd=u=>Math.max(u.stun||0,u.silence||0,u.fearUntil||0)

// Purify resolves an attached bomb BEFORE granting immunity. Check who
// would be hit now, independent of predictions at the end of the fuse.
export function purifyBlast(g,u){
  const b=u.bomb,t=g.time
  if(!b||b.owner.retired)return
  const exposed=h=>enemyDistance(b.owner,h,u,b.radius,t)>=0&&
    !g.damageBlocked(h,false)&&!(h.shroud>t)
  const allies=g.heroes.filter(h=>h!==u&&h.team===u.team&&exposed(h))
  let risk,hpLoss=0
  if(exposed(u)){
    // A visible fuse does not reveal its owner's current combat bonuses.
    if(g.concealed(b.owner,u.team))risk='Unknown damage'
    else{
      const hit={at:t,u:b.owner,power:b.damage,magic:true,spell:true}
      hpLoss=projectHits(g,u,[hit]).hpLoss
      if(hpLoss>=u.hp)risk=curtainReady(u,t)?'Destiny':sanctuaryReady(u,t)?'Revive':'Fatal'
    }
  }
  return {allies,hpLoss,risk}
}

const timedDebuffs={
  imperil:'Imperil',wounded:'Wounded',weakenedUntil:'Weakened',pitWeakness:'Damage penalty',
  pitSunder:'Defense penalty',captivated:'Captivate',burningUntil:'Burning'
}
const controlNames={stun:'Stun',knock_up:'Knock-up',freeze:'Freeze',fear:'Dread',petrify:'Petrification',silence:'Silence'}

// Only inspect effects on the caster. Never infer an attacker's equipment
// or treat a detonated Time Bomb as damage prevented by the cleanse.
function removable(u,t){
  const names=[]
  if(slowed(u,t))names.push('slow')
  for(const key in timedDebuffs)if(u[key]>t)names.push(timedDebuffs[key])
  if(u.dread>t)names.push('Dread')
  if(u.dagger?.until>t)names.push('Sling')
  if(u.holyMark?.until>t)names.push('Holy Mark')
  if(u.mark?.until>t&&u.mark.left)names.push('Golden Cudgel')
  if(u.burn?.left&&u.burn.next+u.burn.left-1>t)names.push('Burn')
  if(u.hunters?.size)for(const h of u.hunters.values()){
    if(h.life===u.life&&h.left){names.push('Hunt');break}
  }
  return names
}

export function applyPurify(u,t,until,dread){
  // Dread is cleared before the bomb resolves. Everything else is sampled
  // afterwards, including any control inflicted by the explosion.
  const cleared=removable(u,t),control=controlStatus(u,t)?.[0]
  if(u.silence>t&&control!=='silence')cleared.unshift('Silence')
  if(control)cleared.unshift(controlNames[control])
  if(dread)cleared.unshift('Dread')
  clearSlows(u)
  clearControl(u)
  for(const key in timedDebuffs)u[key]=0
  Object.assign(u,{dagger:null,burn:null,hunters:null,holyMark:null,mark:null,imperilItem:null,
    purifyCleared:cleared.join(', '),purifyUntil:until,indomitable:Math.max(u.indomitable||0,until)})
}

export function purifyHint(g,u){
  const t=g.time
  if(g.replay||u.common!=='cleanse'||!canUseCommon(g,u))return
  const blast=purifyBlast(g,u)
  if(blast){
    const {allies,risk,hpLoss}=blast
    const loss=risk||(hpLoss?'−'+Math.round(hpLoss)+' HP':'')
    const count=allies.length===1?'1 ally':allies.length?allies.length+' allies':''
    return {cue:'blast',label:'!',detail:['Blast now',loss,count].filter(Boolean).join(' · ')}
  }
  const end=controlEnd(u)
  if(end>t+1e-8){
    const label=tenthsLeft(end,t)+'s'
    return {cue:'break',label,detail:controlStatus(u,t)[1]+' · '+label+' to clear'}
  }
  const threat=purifyForecast(g,u)
  if(threat){
    const label=impactCountdown(threat.at,t)
    const effect=threat.kind[0].toUpperCase()+threat.kind.slice(1)
    return {cue:'prevent',label,detail:effect+' in '+label+' · Resist now'}
  }
  const names=removable(u,t)
  if(names.length){
    const more=names.length>2?' +'+(names.length-2):''
    return {detail:'Remove '+names.slice(0,2).join(' · ')+more}
  }
}
