import {recastMode,burstDeadline} from './recast.js'
import {nextRecast,arrowCount,resolveTiming} from './skill-form.js'
import {starburn} from './ying-timing.js'
import {slingReach} from './gao-motion.js'
import {gaoActions} from './assets/gao-actions.js'
import {secondsLeft,tenthsLeft,pulseLabel,impactTime} from './match-clock.js'
import {chargeDamage,whirlDamage,sealRate,sealBurn} from './arthur.js'
import {chargeContact,excaliburContact,whirl,seal} from './arthur-timing.js'
import {songHeal,earwormDamage,tuneHeal,tuneDefense,repeatRate} from './cai-yan.js'
import {afterglowDamage,sunDamage,bowPower,volleyDuration,volleyPower} from './hou-yi.js'
import {oakDamage,vaultDamage} from './consort-yu.js'
import {windSpeed} from './traits.js'
import {shadowRank,shadowDamage,shadowCooldown} from './gao.js'
import {commonActionLock,commonCooldown,smiteDamage} from './common.js'
import {learnHint,learnLevel,maxRank,maxLevel} from './skill-order.js'
import {skillCooldown,manaHint} from './skill-cooldown.js'
import {frostDamage,iceCapacity} from './zhaojun.js'
import {winterInterval,winterPulses,iceContact} from './zhaojun-timing.js'
import {bladeSpeed} from './movement.js'
import {bladeDamage,tempestDamage,bladeDashBonus,armorAttack,armorBlock} from './kaizer.js'
import {ramDamage,magmaShield,tremorDamage} from './lian-po.js'
import {slashDamage,soulDamage,leapDamage,sweepHealing,shieldPerSoul,soulSlow,ringDefense} from './lu-bu.js'
import {recoveryRate} from './kits.js'
import {grenadeDamage,rocketDamage,airDamage,ordnanceSlow} from './luban.js'
import {bombHit,bombDamage,bombSlow,fieldDamage,fieldBlast,fluxSpeed,fluxRate,timeReduction} from './sun-bin.js'
import {staffShield,vaultStrike,staffSlam,markDamage} from './wukong.js'
import {spearDamage,starDamage} from './ying.js'
import {starReduction,burnDamage} from './starburn.js'
import {thunderDamage,thunderShield} from './devara.js'
import {boltPower,boltShield,landingPower} from './millennium-echo.js'
import {garudaDamage,wingShield,featherSlow} from './garuda.js'
import {formationStart,formationInterval,formationPulses} from './garuda-motion.js'
import {pulsesLeft} from './beam.js'
import {beamShield,cinderSlow,flameDamage} from './angela.js'
import {cleaveTime,cleaveActive,stompTime,leapHit} from './dian-motion.js'
import {dianCastPreview,dianSlow,outburstBase,outburstRate} from './dian-wei.js'
import {mechDamage,mechShield,mechSlow} from './liu-shan.js'
import {hammerDamage,hammerBonus,hammerSlow,spinShield} from './wuyan.js'
import {windHit,windLast} from './qiao-timing.js'
import {qiaoDamage} from './xiao-qiao.js'
import {dajiDamage,charmDuration,repeatHeart} from './daji.js'
import {dajiRelease,soulDistance,soulSpeed} from './daji-timing.js'

const percent=n=>+(100*n).toFixed(2)+'%'
const value=(n,label='damage')=>Math.round(n)+' '+label

const contact=(time,action='hit')=>Math.round(time*1000)+' ms to '+action
// The first contact counts. An enemy leaving the area can miss repeats.
function repeats(field,label){
  const count=Math.min(field.limit,Math.ceil(field.duration/field.repeat))
  return 'Up to '+count+' '+label+' at '+field.repeat+'s intervals'
}

export function outburstDetails(u,t,intensity){
  const rank=u.ranks[1]-1,scale=intensity*recoveryRate(u,t)
  return [percent(outburstRate(rank)*scale)+' lifesteal',value(outburstBase(rank)*scale,'HP per hit')]
}

// Show the first unmitigated hit or primary benefit. Use the same
// zero-based rank offset as the cast functions.
export function skillDetails(p,i,t){
  if(!p.ranks[i])return []
  const h=p.hero,r=p.ranks[i]-1,a=p.bonus?.attack||0,m=p.magic||0
  switch(h.id){
    case 166:{
      if(!i)return [value(chargeDamage(p)),contact(chargeContact,'hit after Attack')]
      if(i===1)return [value(whirlDamage(r,p),'per pulse'),repeats(whirl,'pulses')]
      return [percent(sealRate(r))+' max HP',value(sealBurn(r),'per burn'),contact(excaliburContact),repeats(seal,'burns')]
    }
    case 184:{
      if(!i)return [value(songHeal(r,m),'HP per pulse'),value(songHeal(r,m)/2,'for minions')]
      if(i===1)return [value(earwormDamage(r,m),'first hit'),value(earwormDamage(r,m)*repeatRate,'repeat hit')]
      return [value(tuneHeal(r,m),'HP per pulse'),'+'+value(tuneDefense(r,m),'both defenses')]
    }
    case 169:{
      if(i)return [i===1?value(afterglowDamage(r,a),'center damage'):value(sunDamage(r,a))]
      const power=volleyPower(r,p.atk)
      return [volleyDuration+'s',value(power,'per shot'),value(bowPower(power,true),'at 3 stacks'),
        value(bowPower(power,true,true),'per extra target')]
    }
    case 174:return [!i?value(oakDamage(r,a),'first hit'):i===1?percent(windSpeed(r+1))+' passive attack speed':value(vaultDamage(r,a),'first bolt')]
    case 153:{
      const {split,sling,strike}=gaoActions
      const timing=[split.contact+' ms to hit · Shadow selects at '+split.select+' ms',
        sling.release+' ms to throw · '+slingReach+' reach · Stops at first hero',
        strike.dash+' ms to dash · '+strike.active+' ms active · Once per enemy']
      return [value(shadowDamage(r,a,i),i?'damage':'per hit'),timing[i]]
    }
    case 152:{
      const damage=frostDamage(r,m,i)
      return i===2?[value(damage,'per pulse'),Math.ceil(iceCapacity(p))+' shield',
        'First pulse at '+iceContact[2]+'s','Up to '+winterPulses+' pulses at '+winterInterval+'s intervals']:[value(damage)]
    }
    case 193:{
      const attack=a+armorAttack(p,t)
      if(i===1)return [value(tempestDamage(r,attack),'per hit before isolation'),value(bladeDashBonus(r,attack),'extra dash damage'),
        '+'+bladeSpeed(p)+' move speed out of combat']
      return [!i?value(bladeDamage(r,attack)):value(armorBlock(p),'blocked per hit')]
    }
    case 105:return [!i?value(ramDamage(r,p))+' + 5% max HP':i===1?value(magmaShield(r,p),'shield'):value(tremorDamage(r,p),'first outer hit')]
    case 123:{
      if(i===1)return [value(soulDamage(r,a)),value(shieldPerSoul(p,r),'shield per soul'),percent(soulSlow(r))+' slow']
      const heal=sweepHealing(p,r,i===2)*recoveryRate(p,t)
      if(!i)return [value(slashDamage(r,a)),value(heal,'HP per enchanted hit')]
      return [value(leapDamage(r,a)),'+'+ringDefense(r)+' defenses',value(heal,'HP per hero')]
    }
    case 112:
      if(i===1)return [value(rocketDamage(r,a),'damage')]
      return [value(i===2?airDamage(r,a):grenadeDamage(r,a),i===2?'per bomb':'damage'),percent(ordnanceSlow(r))+' slow']
    case 118:{
      if(!i)return [value(bombHit(r,m),'on hit'),value(bombDamage(r,m),'explosion damage'),percent(bombSlow(r))+' slow']
      if(i===1)return ['+'+fluxSpeed(r)+' move speed',percent(timeReduction(p))+' cooldown reduction',percent(fluxRate(r))+' damage restored']
      const shot={rank:r,magic:m}
      return [value(fieldDamage(shot),'on impact'),value(fieldBlast(shot),'after 5s')]
    }
    case 167:return i===2?[value(staffSlam(r,a)),value(markDamage(r,a),'per mark')]:
      [i===1?value(vaultStrike(r,a),'vault damage'):value(staffShield(p),'shield')]
    case 538:{
      if(!i)return [value(spearDamage(r,a),'per hit')]
      if(i===1)return [value(spearDamage(r,a),'uncharged'),value(spearDamage(r,a)*2,'fully charged'),percent(.15+.03*r)+' slow']
      const main=starDamage(r,a)
      return [value(main,'per dash'),value(main/2,'per stab'),percent(starReduction(r+1))+' damage reduction',
        value(main*2/3,'spin damage'),value(burnDamage(r,a),'per burn tick')]
    }
    case 537:if(i===2)return [value(boltPower(r,m),'per bolt'),value(boltShield(r,p),'shield per hit'),
      value(landingPower(r,m),'landing damage')]
  }
  const detail=[]
  if(h.id===110){
    detail.push(Math.round(garudaDamage(p,i))+[' per pulse',' damage',' per arrow'][i])
    if(!i)detail.push(Math.round(featherSlow(p)*100)+'% slow','First hit at '+formationStart+'s',
      'Up to '+formationPulses+' pulses at '+formationInterval+'s intervals')
    if(i===1)detail.push(Math.round(wingShield(p))+' shield')
  }
  if(h.id===537&&i<2){
    detail.push(Math.round(thunderDamage(p,i))+' damage')
    if(!i)detail.push(Math.round(thunderShield(p))+' shield')
  }
  if(h.id===142){
    detail.push(Math.round(flameDamage(p,i))+[' first hit',' per pulse',' per strike'][i])
    if(i===1)detail.push(Math.round(cinderSlow(p)*100)+'% slow')
    if(i===2)detail.push(Math.round(beamShield(p))+' shield')
  }
  if(h.id===129){
    const {power,gained}=dianCastPreview(p,i,t)
    detail.push(value(power,['extra damage','damage','true damage'][i]))
    if(gained)detail.push('Includes +'+gained+' Rage')
    if(i)detail.push(contact(i===1?stompTime:leapHit),percent(dianSlow(i,r))+' slow')
    else detail.push(contact(cleaveTime,'cleave after Attack'),Math.round(cleaveActive*1000)+' ms active · Once per enemy')
    if(i===1)detail.push(...outburstDetails(p,t,1))
  }
  if(h.id===114){
    detail.push(Math.round(mechDamage(p,i))+(i===2?' per hit':' damage'))
    if(!i)detail.push(Math.round(mechShield(p))+' shield')
    if(i===2)detail.push(+(100*mechSlow(p)).toFixed(1)+'% slow')
  }
  if(h.id===117){
    const damage=hammerDamage(p,i)
    detail.push(Math.round(damage)+[' bonus damage',' damage',' per hit'][i])
    if(i)detail.push(value(damage*hammerBonus,i===1?'at center':'at edge'))
    if(!i)detail.push(Math.round(100*hammerSlow(p))+'% slow')
    if(i===2)detail.push(Math.round(spinShield(p))+' shield per stack')
  }
  if(h.id===106){
    detail.push(Math.round(qiaoDamage(p,i))+(i===1?' damage':' first hit'))
    if(i===1)detail.push('Launch at '+impactTime(0,windHit).toFixed(2)+'–'+impactTime(0,windLast).toFixed(2)+'s')
  }
  if(h.id===109){
    const damage=dajiDamage(p,i)
    detail.push(value(damage,i===2?'damage per heart':'damage'))
    if(i<2)detail.push(Number(dajiRelease(i).toFixed(2))+'s windup')
    detail.push(i===0?(soulDistance/soulSpeed).toFixed(2)+'s flight to max range':i===1?charmDuration+'s stun':
      value(damage*repeatHeart,'per repeat hit'))
  }
  return detail
}

export function readyState(end,t){
  const left=secondsLeft(end,t)
  return left?left+'s left':'Ready'
}

export function commonSummary(g,damage){
  const p=g.player
  const detail=[+commonCooldown(p,g.time).toFixed(2)+'s cooldown']
  if(damage&&['execute','cleanse','stun','intimidate'].includes(p.common))detail.push(damage)
  if(p.common==='smite')detail.push(damage||smiteDamage(p)+' vs monsters')
  const lock=!(p.commonReady>g.time)&&commonActionLock(p,g.time)
  detail.push(p.teleport?'Channeling':lock||readyState(p.commonReady,g.time))
  return detail.join(' · ')
}

export function shadowSummary(g){
  const p=g.player,cooldown=shadowCooldown(p)
  const changed=p.shadowReady>g.time&&p.shadowDuration!==cooldown
  return 'Rank '+shadowRank(p)+' · '+cooldown+(changed?'s next cooldown · ':'s cooldown · ')+readyState(p.shadowReady,g.time)
}

// The next press consumes a follow-up, not a second full cooldown.
// Burst uses the damage stored when Garuda opened his wings.
function followDetails(p,i,t,mode){
  const rank=p.ranks[i]-1
  const left=end=>tenthsLeft(end,t)+'s left'
  if(mode==='stop')return [left(p.beam),pulseLabel(pulsesLeft(p,t))]
  if(mode==='burst')return [left(burstDeadline(p.volley)),arrowCount(p.volley.left)+' left',value(p.volley.damage??garudaDamage(p,i),'per arrow')]
  if(mode==='free')return ['6 Resolve',...skillDetails(p,i,t),'Original cooldown · '+readyState(p.cd[i],t)]
  const bonus=p.bonus?.attack||0,main=starDamage(rank,bonus),spin=mode==='circle'
  return [left(spin?p.star.start+starburn.back:p.star.until),value(spin?main*2/3:main),value(burnDamage(rank,bonus),'per burn tick')]
}

// Both the pause menu and the desktop action bar use the current loadout.
export function skillSummary(g,i){
  const p=g.player,rank=p.ranks[i]
  const mode=rank&&recastMode(p,i,g.time)
  if(mode){
    const state=mode==='free'?resolveTiming(g,i)?.hint??'Free cast':'Recast · 0 MP'
    return ['Rank '+rank,state,...followDetails(p,i,g.time,mode)].join(' · ')
  }
  const opening=rank&&nextRecast(p,i,g.time)
  if(opening)return ['Rank '+rank,opening.hint,'Recast · 0 MP'].join(' · ')
  const detail=[rank?'Rank '+rank:learnHint(p,i)]
  if(!rank){
    const planned=p.skillOrder.indexOf(i)+1,first=learnLevel(p,i)
    if(first!=null&&planned>first)detail.push('Planned Lv. '+planned)
  }
  detail.push(+g.cooldown(p,i).toFixed(2)+'s cooldown')
  if(g.suggestedSkill(p)===i)detail.push('Suggested upgrade')
  if(rank)detail.push(...skillDetails(p,i,g.time))
  else if(!g.canUpgrade(p,i))detail.push('Rank 1',...skillAtRank(p,i,1,g.time).details)
  if(p.maxMana)detail.push(p.hero.cost[i]+' MP')
  if(rank){
    const mana=manaHint(p,i,mode)
    if(!mana||p.cd[i]>g.time)detail.push(readyState(p.cd[i],g.time))
    if(mana)detail.push(mana)
  }
  return detail.join(' · ')
}

// Hold the current build, hero level and active buffs fixed across ranks.
export function skillAtRank(p,i,rank,time){
  const u={...p,ranks:p.ranks.slice()}
  if(i===3){
    u.ranks[2]=rank-1
    return {rank,cooldown:shadowCooldown(u),details:[rank===1?'Starting skill':'Ultimate rank '+(rank-1)]}
  }
  u.ranks[i]=rank
  return {rank,cooldown:skillCooldown(u,i,time),details:skillDetails(u,i,time)}
}

export function liveSkillRanks(g,i){
  return skillRanks(g.player,i,g.time)
}

export function skillRanks(unit,i,time){
  const rows=[]
  for(let level=1;level<=maxLevel;level++){
    const rank=i===3?1+maxRank(level,2):maxRank(level,i)
    if(rank>rows.length)rows.push({level,...skillAtRank(unit,i,rank,time)})
  }
  return rows
}

export function upgradeSummary(g,i,compare=false){
  const p=g.player
  if(!g.canUpgrade(p,i))return ''
  const {rank,cooldown,details}=skillAtRank(p,i,p.ranks[i]+1,g.time)
  // A warning, an unlearned slot or a follow-up can replace the normal
  // summary. Keep the entire upgrade visible in those cases.
  const current=compare&&p.ranks[i]&&!recastMode(p,i,g.time)&&!nextRecast(p,i,g.time)&&skillDetails(p,i,g.time)
  const effects=current?details.filter((text,k)=>text!==current[k]):details
  return ['Rank '+rank,+cooldown.toFixed(2)+'s cooldown',...effects].join(' · ')
}
