import {beamGuard} from './beam.js'
import {blazeSpeed} from './angela.js'
import {qiaoActions} from './assets/qiao-actions.js'
import {skillCost} from './skill-mana.js'
import {iceShots} from './zhaojun-timing.js'
import {reignInterval,reignRadius,reignTargets} from './reign.js'
import {boltCount} from './millennium-echo.js'
import {daybreakBonus,daybreakSpeed} from './daybreak.js'
import {rangePoints} from './movement.js'
import {skyReduction,maimUntil,maimReduction} from './sky.js'
import {linkPartner,linkEnd,linkRange,linkRisk} from './starburst.js'
import {teamHealing,healingForecast,pulseEstimate} from './recovery.js'
import {awakeningStatus,boltInterval,shieldDelay} from './awakening.js'
import {nearbyBomb,bombAdvice} from './bomb-safety.js'
import {impactTime,secondsLeft,tenthsLeft,impactCountdown,pulseLabel} from './match-clock.js'
import {spinEnd,spinTicks,slowingPulse} from './mech-timing.js'
import {cooldownFactor,azureActive,azureMana,azureReduction,nextAzureAt} from './skill-cooldown.js'
import {campPenalty,chaseBonus,vanguardPenalty} from './traits.js'
import {crimsonDamage,crimsonSlow,slowPerStack,slowStacks,burnDuration,burnPeriod} from './crimson.js'
import {invading,junglePenalty,guardEnd} from './jungle-guard.js'
import {riverActions} from './assets/river-actions.js'
import {reignDamage,reignSpeed,reignCombat,reignRoaming,bondPenalty} from './river-rewards.js'
import {arrowCount} from './skill-form.js'
import {burstDeadline} from './recast.js'
import {chargeRemaining,chase} from './ying-timing.js'
import {starReduction} from './starburn.js'
import {heroes,skillImage} from './heroes.js'
import {passives} from './passives.js'
import {outburstDetails} from './skill-details.js'
import {stackReadout} from './passive-details.js'
import {items,itemEffectNotes} from './equipment.js'
import {auraRecipients,roamRange,mirrorInterval,pickupRemaining,rallySpeed,rallyInCombat,rallyRamp} from './roaming.js'
import {commonSkills} from './common.js'
import {shadowThreat} from './shadow-warning.js'
import {shadowRemaining,shadowInfo,slingSlow} from './gao.js'
import {shadowAttackSpeed} from './attack-speed.js'
import {slingBurst} from './contact-control.js'
import {fountainSpeed,guardDuration,insideFountain,springGain} from './fountain.js'
import {springInterval} from './assets/terrain/fountain.js'
import {protectionPercent,towerPenalty,towerGuidance} from './structures.js'
import {vanguardBoosted,vanguardWait} from './arthur.js'
import {sprintSpeed} from './movement.js'
import {windSpeed} from './boots.js'
import {sanctuaryStatus} from './sanctuary.js'
import {mechSpeed} from './liu-shan.js'
import {earthLeft,earthShield,spinCount,spinSpeed,spinStacks} from './wuyan.js'
import {barrageReady,ordnanceSlow,ordnanceDuration} from './luban.js'
import {airBomb,airSupport,scansLeft} from './projectiles.js'
import {heavyReady,spiritReduction,spiritSpeed} from './lian-po.js'
import {arenaDefense,leapPhase,soulActive} from './lu-bu.js'
import {shroudHaste,vaultHaste,vaultDuration} from './wukong.js'
import {frostPenalty,frostAttackPenalty,shieldStatus} from './zhaojun.js'
import {stacks as bowStacks} from './hou-yi.js'
import {peaceMove,wildfireGuard,wildfireMove,thrustSlow,chargeSpeed} from './ying-stats.js'
import {chargeLevel,spearForms,spearCount} from './ying.js'
import {onPath,pathReduction,pathBonus} from './shadow.js'
import {captivatePenalty} from './daji.js'
import {hourglassSpeed,lapseRate} from './sun-bin.js'
import {songStats,alliedSong,hymnHaste} from './cai-yan.js'
import {recoveryRate} from './kits.js'

const source=(name,file,detail)=>({name,icon:'assets/'+file+'.png',detail})
const itemIndex=new Map(items.map(({id,name,icon,roam,note})=>[id,{name,icon,roam,detail:itemEffectNotes[id]??note}]))
const itemEffects=[
  ['scarSlow','Frostscar',13310,true],
  ['moonUntil','Moonguard',1239,false,1242],['curtainUntil','Dark Curtain',1127],
  ['coldUntil','Cold Steel',1333,true],['shockUntil','Frost Shock',1336,true],
  ['stormStrike','Storm Strike',1136]
]

// Keep a single touch target when the slow ends before the damage
// penalty. Each enemy has an independent protection deadline.
function maimStatus(g,p,t){
  const slow=p.maimSlow>t
  let end=slow?p.maimSlow:0,targets
  for(const owner of g.heroes){
    const until=maimUntil(owner,p)
    if(!(until>t))continue
    end=Math.max(end,until)
    const name=g.concealed(owner,p.team)?'an unseen enemy':owner.hero.name
    targets??=[]
    targets.push(name+' ('+tenthsLeft(until,t)+'s)')
  }
  if(!end)return
  const timer=tenthsLeft(end,t)+'s',duration=slow&&tenthsLeft(p.maimSlow,t)+'s'
  const speed=p.maimRate?Math.round(p.maimRate*100)+'% slower':'slower'
  const movement=slow?'You move '+speed+' for '+duration+'.':''
  const damage=targets?'You deal '+maimReduction+'% less physical and magic damage to '+targets.join(', ')+'.':''
  const label=targets?'Maim · '+timer:'Slow · '+timer
  return {key:'maimSlow',name:'Maim',icon:itemIndex.get(11311).icon,negative:true,end,timer,
    label:slow&&targets?[label,'Slow · '+duration]:label,detail:[damage,movement].filter(Boolean).join(' ')}
}

const skills=new Map()
for(const h of heroes){
  const [name,text]=passives[h.id]
  skills.set(h.id+'-p',source(h.name+' · '+name,'skills/'+h.id+'-passive',text))
  for(const [i,[name,,detail]] of h.skills.entries())
    skills.set(h.id+'-'+i,{name:h.name+' · '+name,icon:skillImage(h,i),detail})
}
const skill=(id,i='p')=>skills.get(id+'-'+i)
const extraBolt={...skill(174),
  detail:'Protecting Winds guarantees an extra slowing bolt on your next attack against a unit. Hitting a tower or crystal keeps the bolt ready.'}
const shadow=source('Gao Changgong · Shadow','skills/153-3',shadowInfo)
const common=key=>source('Common skill · '+commonSkills[key].name,'skills/common-'+key,commonSkills[key].description)
// Roaming effects can outlive a quick equipment swap. Keep the icon from
// the cast and describe the active part of the equipment on either ally.
function roaming(id,detail){
  const item=itemIndex.get(id),skill=item.roam.skill
  return {name:item.name+' · '+skill.name,icon:item.icon,detail:detail||skill.text}
}

// Repeated 1/30 s steps can land just below an integer percentage.
const percentCharged=fraction=>Math.floor(100*fraction+1e-7)

// Each entry has a stable identity even when its label or icon changes.
// Only expose effects the player can feel. Never include a hidden caster's
// position or read another player's bag to identify an ambiguous source.
export function statusList(g,{movement='Steer',castLock,queueSlot}={}){
  const p=g.player,t=g.time,id=p.hero.id,list=[]
  const left=end=>secondsLeft(end,t)+'s'
  function stacked(id,key){
    const passive=skill(id)
    return {...passive,detail:stackReadout(p,t,key)+'. '+passive.detail}
  }
  function add(key,label,info,end,style='',negative=false,icon){
    list.push({key,label,name:info.name,detail:info.detail??info.note,icon:icon?'assets/'+icon+'.png':info.icon,
      end,style,negative})
  }
  function timed(key,label,info,style='',negative=false){
    if(p[key]>t)add(key,label+' '+left(p[key]),info,p[key],style,negative)
  }
  function gear(base,upgrade){
    return itemIndex.get(upgrade&&p.bag.some(i=>items[i]?.id===upgrade)?upgrade:base)
  }
  const pending=g.input?.order?.skill,approach=g.input?.skillIndicator?.approach
  const slot=pending??approach
  if(slot!=null&&!castLock&&!g.input.cancel&&p.hp&&p.cd[slot]<=t&&p.mana>=skillCost(p,slot)){
    const target=pending!=null?g.input.order.target:g.input.castTarget
    const label=pending!=null?'Approaching':'Move to cast'
    add('approach',label,{...skill(id,slot),
      detail:'Approach '+(target?.hero?.name??'the selected enemy')+' and cast when in range. Steer to cancel.'},null)
  }
  const carrier=nearbyBomb(g)
  if(carrier){
    const {damage,until}=carrier.bomb
    const who=carrier.hero?.name??(carrier.team===2?'a monster':'a minion')
    const detail=`Move away from ${who}. The blast deals ${Math.round(damage)} magic damage before defenses. It goes off early if the carrier dies.`
    const timer=impactCountdown(until,t)
    list.push({...skill(118,0),key:'nearbyBomb',label:'Move out · '+timer,detail,end:until,timer,style:'danger',negative:true})
  }
  if(p.hp&&p.auraSource){
    const own=p.auraSource===p,guardian=!!p.auraDefense
    const item=itemIndex.get(guardian?1714:1711)
    const label=guardian?'Defense +'+Math.round(p.auraDefense):'Attack speed +'+p.auraSpeed+'%'
    const bonus=guardian?
      '+'+Math.round(p.auraDefense)+' physical and magic defense and restores '+Number((100*p.auraRegen).toFixed(2))+'% max HP every 5s.':
      '+'+p.auraSpeed+'% attack speed and '+p.auraSpeed*.75+'% cooldown reduction and restores '+p.auraMana+' mana every 5s.'
    if(own){
      const count=auraRecipients(g,p)
      add('roamAura',label,{name:item.name+' · Your aura',icon:item.icon,
        detail:'Grants '+bonus+' '+count+(count===1?' ally receives':' allies receive')+' half the bonus within '+roamRange+' units.'},null)
    }else add('sharedAura',label,{name:item.name+' · Shared aura',icon:item.icon,
      detail:'Nearby ally grants '+bonus},null)
  }
  if(p.roam?.tier===3&&pickupRemaining(p)){
    const end=g.roaming[p.team].retrieveAt
    if(end>t)add('retrieveCoin','Coin '+left(end),{
      name:'Guerrilla',icon:itemIndex.get(p.roam.id).icon,
      detail:'Bring one unclaimed minion coin to you every 10s while alive. '+pickupRemaining(p)+' gold left for your team to collect.'
    },end)
  }
  if(p.hp&&invading(p,t))add('junglePenalty','Damage dealt −'+protectionPercent(junglePenalty),
    source('Jungle Spirit’s Blessing','jungle-guard','You deal 15% less physical and magic damage inside the enemy jungle. Leave the area or wait until 4:00.'),
    guardEnd,'danger junglePenalty',true)
  const penalty=towerPenalty(g,p)
  if(penalty)add('towerPenalty','Damage dealt −'+protectionPercent(penalty),
    source('Enemy tower','notify-tower-red',towerGuidance(g)),null,'danger towerPenalty',true)
  if(castLock&&queueSlot!=null)add('castLock',castLock,{...skill(id,queueSlot),
    detail:'Release to queue this skill. Its target and cost are checked again when the lock ends.'},null)
  else if(castLock)add('castLock',castLock,source('Skill unavailable','skill-locked','The selected skill cannot be released yet.'),null,'',true)
  if(azureActive(p,t)){
    const total=1-cooldownFactor(p,t),gain=total-(1-cooldownFactor(p))
    const mana=p.maxMana?' Restore '+Number((p.maxMana*azureMana).toFixed(2))+' extra mana per second. Next in '+tenthsLeft(nextAzureAt(p,t),t)+'s.':''
    const detail='Cooldown reduction +'+protectionPercent(azureReduction)+'. Effective bonus +'+
      protectionPercent(gain)+' · '+protectionPercent(total)+' total (40% cap).'+mana
    timed('azure','Azure',source('Azure Golem','map-golem',detail),'azure')
  }
  const stacks=protectionPercent(slowPerStack)+' per stack, up to '+protectionPercent(slowStacks*slowPerStack)
  timed('crimson','Crimson',source('Crimson Golem','map-golem','Basic hits slow by '+stacks+'. Deal '+
    crimsonDamage(p.level)+' true damage per second for '+burnDuration+'s ('+crimsonDamage(p.level,true)+' per second to monsters).'),'crimson')
  if(p.vanguardSlow>t+1e-8){
    const rate=protectionPercent(vanguardPenalty)
    add('vanguardSlow','Slow −'+rate+' · '+tenthsLeft(p.vanguardSlow,t)+'s',
      source('Vanguard','map-vanguard','Vanguard attacks reduce movement speed by '+rate+' for 1s.'),p.vanguardSlow,'',true)
  }
  const campSlow=campPenalty(p,t)
  if(campSlow){
    const name=p.campSource==='boar'?'Tusked Boar':'Lizard'
    add('campSlow','Slow −'+protectionPercent(campSlow)+' · '+left(p.campSlow),
      source(name,'map-wild','Movement speed −5% per stack for 2s. Stacks up to 3 times.'),p.campSlow,'',true)
  }
  if(p.chill>t+1e-8)add('crimsonSlow','Slow −'+protectionPercent(crimsonSlow(p))+' · '+left(p.chill),
    source('Crimson Golem','map-golem','Crimson slows you by '+stacks+'.'),p.chill,'',true)
  function skillSlow(key,rate,hero,slot){
    const end=p[key],info=skill(hero,slot)
    const slow=protectionPercent(rate),timer=tenthsLeft(end,t)+'s'
    list.push({...info,key,label:'Slow −'+slow+' · '+timer,
      detail:info.name.split(' · ').at(-1)+' reduces your movement speed by '+slow+'.',end,timer,negative:true})
  }
  if(p.brandSlow>t)skillSlow('brandSlow',p.brandPenalty,193,0)
  if(p.cinderSlow>t)skillSlow('cinderSlow',p.cinderRate,142,1)
  if(p.burn?.left){
    const end=p.burn.next+(p.burn.left-1)*burnPeriod
    if(end>t)add('crimsonBurn','Burn ×'+p.burn.left,source('Crimson Golem','map-golem',
      'Take true damage each second. Further basic hits refresh the burn.'),end,'',true)
  }
  if(p.hunters?.size){
    let pulses=0,end=t
    for(const h of p.hunters.values()){
      if(h.life!==p.life||!h.left)continue
      pulses+=h.left
      end=Math.max(end,h.next+(h.left-1)*.5)
    }
    if(pulses)add('huntBurn','Hunt ×'+pulses,source('Jungle equipment · Hunter','items/1511',
      'You take damage every half second. Further hits refresh the burn. The count shows the remaining hits.'),end,'',true)
  }
  if(p.reign>t+1e-8){
    const speed=p.darkReign?' Move speed +'+Math.round(100*reignSpeed(p,t))+'% ('+Math.round(100*reignCombat)+'% in combat, '+Math.round(100*reignRoaming)+'% outside).':''
    const cooldown=p.boltReady>t&&p.boltReady<p.reign?tenthsLeft(p.boltReady,t)+'s':''
    const bolt=p.boltReady>=p.reign?'Bolt spent':cooldown?'Bolt in '+cooldown:'Bolt ready'
    add('reign',['Reign '+left(p.reign),bolt],source(p.darkReign?'Dark Tyrant':'Tyrant',p.darkReign?'notify-tyrant-dark':'notify-tyrant',
      'Every '+reignInterval+'s a hit chains lightning to up to '+reignTargets+' targets, jumping up to '+reignRadius*100+' range each time. Deals '+
      reignDamage(p,true)+' magic damage to heroes and '+reignDamage(p,false)+' to other units.'+speed),p.reign,'reign')
  }
  const storm=awakeningStatus(p,t)
  if(storm)add('stormUntil',['Storm '+left(p.stormUntil),storm.label],source('Tempest Dragon','notify-storm',
    `Shield ${storm.shield}. Refills after ${shieldDelay}s out of combat. Lightning deals true damage every ${boltInterval}s equal to ${riverActions.awakening.hero*100}% of max HP for heroes and ${riverActions.awakening.other*100}% for minions and monsters. Hitting a defender can draw tower fire.`),p.stormUntil,'stormUntil')
  if(p.primalUntil>t){
    const dark=!p.primalEarly
    timed('primalUntil','Primal Bond',source(dark?'Dark river boss':'River boss',
      'notify-'+(p.primalSource||'overlord')+(dark?'-dark':''),
      'Deal '+Math.round(100*bondPenalty(p.primalEarly))+'% less damage to river bosses, including Smite. Thunder covers a wider area.'),'primalUntil',true)
  }
  for(const key of ['pitSunder','pitWeakness']){
    if(!(p[key]>t))continue
    const overlord=p[key+'Source']==='overlord',sunder=key==='pitSunder'
    const loss=Math.round(100*(sunder?riverActions.sunder:riverActions.weakness).reduction)+'%'
    timed(key,(sunder?'Defense −':'Damage −')+loss,source(
      overlord?'Shadow Overlord':'Dark Tyrant',overlord?'notify-overlord-dark':'notify-tyrant-dark',
      sunder?'Physical and magic defense are reduced by '+loss+'. Further hits refresh the duration.':
        'Deal '+loss+' less physical and magic damage after the slam.'),'',true)
  }
  const recovery=p.wounded>t||p.imperil>t?' Current healing is '+Math.round(100*recoveryRate(p,t))+'% of normal.':''
  if(p.wounded>t)timed('wounded','Wounded',source('Tempest Dragon','notify-storm','Damaging the dragon reduces healing by '+Math.round(100*(1-riverActions.wound.healing))+'% for '+riverActions.wound.duration/1000+'s.'+recovery),'wounded',true)
  timed('dread','Dread',skill(110,2),'dread',true)
  timed('legacyUntil','Legacy',skill(537,2),'legacyUntil')
  timed('enchant','Enchant',skill(123),'enchant')
  const meter=p.shadowRefill?(t<p.shadowRefill?' · Paused':' · Refilling'):''
  if(p.hiddenUntil>t)add('hiddenUntil','Stealth '+left(p.hiddenUntil)+meter,shadow,p.hiddenUntil,'hiddenUntil')
  timed('fade','Fade',shadow,'fade')
  for(const [key,label] of [['smiteSpeed','+30%'],['smiteSlow','−30%']]){
    if(p[key]>t+1e-8)add(key,label+' speed · '+Number(tenthsLeft(p[key],t))+'s',
      {...common('smite'),name:'Smite Aura'},p[key],'bow '+key,key==='smiteSlow')
  }
  const boost=p.baseGuardUntil>t?fountainSpeed(p,t):0
  if(boost)add('baseGuardUntil','Home Guard +'+Math.ceil(boost*100-1e-8)+'% · '+left(p.baseGuardUntil),
    source('Fountain','guard-blue','Your respawn grants 50% movement speed. The bonus fades over '+guardDuration(p.spawnedAt)+'s. The platform keeps you at full boost while you stay inside.'),p.baseGuardUntil,'bow')
  if(p.hp&&p.springPulseAt>t&&(p.hp<p.max||p.mana<p.maxMana)&&insideFountain(p,p.team)){
    const gains=[]
    if(p.hp<p.max)gains.push('+'+Math.ceil(Math.min(p.max-p.hp,p.max*springGain))+' HP')
    if(p.mana<p.maxMana)gains.push('+'+Math.ceil(Math.min(p.maxMana-p.mana,p.maxMana*springGain))+' mana')
    const missing=Math.max(1-p.hp/p.max,p.maxMana?1-p.mana/p.maxMana:0)
    const pulses=Math.max(1,Math.ceil(missing/springGain-1e-8))
    const finish=impactTime(t,p.springPulseAt-t+(pulses-1)*springInterval)
    const detail='Stay on the platform to restore '+100*springGain+'% of maximum HP'+(p.maxMana?' and mana':'')+
      ' every '+springInterval+'s. '+pulseLabel(pulses)+' from the fountain alone.'
    add('springPulseAt','Fountain · '+gains.join(' · '),source('Fountain','notify-crystal-blue',detail),finish,'heal')
  }
  const spell=commonSkills[p.common]
  if(p.common!=='smite'&&spell?.timer&&p[spell.timer]>t+1e-8){
    const end=p[spell.timer],remaining=end-t-1e-8,info=common(p.common)
    if(p.common==='cleanse')info.detail=(p.purifyCleared?'Cleared '+p.purifyCleared+'. ':'')+
      'Immune to crowd control. You can still take damage.'
    if(p.common==='sprint')info.detail='Move speed +'+Math.round(100*sprintSpeed(p,t))+'%. '+info.detail
    add(spell.timer,spell.name+' '+(remaining<2?Math.ceil(remaining*10)/10:Math.ceil(remaining))+'s',info,end,'bow')
  }
  if(p.impactSlow>t){
    // The slow is felt even when the caster moves out of sight. Report
    // its strength and duration without tracking the caster's position.
    const item=itemIndex.get(p.impactRate===.9?1351:1341)
    const amount=Math.round(p.impactRate*100)+'%',timer=tenthsLeft(p.impactSlow,t)+'s'
    list.push({key:'impactSlow',name:item.name,icon:item.icon,negative:true,end:p.impactSlow,timer,
      label:'Impact −'+amount+' · '+timer,detail:'Movement slowed by '+amount+'. Leave the ring to avoid the freeze.'})
  }
  if(p.daybreakUntil>t){
    // Keep the version actually cast, even after an upgrade or sale.
    const sunpool=p.sunpool??p.bag.some(i=>items[i]?.id===1156)
    const item=itemIndex.get(sunpool?1156:1141),timer=tenthsLeft(p.daybreakUntil,t)+'s'
    const reach=daybreakBonus(p,t),speed=Math.round(daybreakSpeed(sunpool)*100)
    const bonus='+'+speed+'% move'+(reach?' · +'+rangePoints(reach)+' range':'')
    list.push({key:'daybreakUntil',name:item.name,icon:item.icon,detail:item.detail,end:p.daybreakUntil,timer,
      label:['Daybreak · '+timer,bonus]})
  }
  let pendingHealing
  const remainingHP=key=>Math.round((pendingHealing??=healingForecast(p,t,g))?.[key]||0)
  if(p.traceUntil>t){
    const item=itemIndex.get(1161),timer=tenthsLeft(p.traceUntil,t)+'s'
    const amount=remainingHP('trace')
    const active=p.traceBreak>t?'Ending':'Traceless'
    const note=p.traceBreak>t?' An attack or skill shortened the remaining time.':''
    list.push({key:'traceUntil',name:item.name,icon:item.icon,end:p.traceUntil,timer,
      detail:item.detail+note+' '+amount+' HP of healing expected.',
      label:amount?[active+' · '+timer,'+'+amount+' HP']:active+' · '+timer})
  }
  if(p.counterUntil>t){
    const item=itemIndex.get(1327),timer=tenthsLeft(p.counterUntil,t)+'s'
    list.push({key:'counterUntil',name:item.name,icon:item.icon,detail:item.detail,end:p.counterUntil,timer,
      label:'Countersiege · '+timer})
  }
  if(p.bloodUntil>t){
    const phantom=p.phantom??p.bag.some(i=>items[i]?.id===1350)
    const item=itemIndex.get(phantom?1350:1328),timer=tenthsLeft(p.bloodUntil,t)+'s'
    const shield=Math.ceil(p.furyShield||0),state=p.bloodConversion
    const unpaid=state?Math.ceil(state.hp*(1-state.paid)-1e-8):0
    const detail=unpaid>0?'Up to '+unpaid+' HP left to spend. '+item.detail:item.detail
    list.push({key:'bloodUntil',name:item.name,icon:item.icon,detail,end:p.bloodUntil,timer,
      label:['Blood Fury · '+timer,shield+' shield']})
  }
  if(p.phantomUntil>t&&!(p.bloodUntil>t)){
    const item=itemIndex.get(1350),timer=tenthsLeft(p.phantomUntil,t)+'s'
    list.push({key:'phantomUntil',name:item.name,icon:item.icon,end:p.phantomUntil,timer,
      label:'Phantom · '+timer,detail:'The shield has expired. Your ring can still damage nearby enemies.'})
  }
  if(p.skyUntil>t){
    const dome=p.dome??p.bag.some(i=>items[i]?.id===1157)
    const item=itemIndex.get(dome?1157:11311),timer=tenthsLeft(p.skyUntil,t)+'s'
    list.push({key:'skyUntil',name:item.name,icon:item.icon,detail:item.detail,end:p.skyUntil,timer,
      label:'Dispel −'+skyReduction(dome)+'% · '+timer})
  }
  const maim=maimStatus(g,p,t)
  if(maim)list.push(maim)
  for(const [key,label,base,negative,upgrade] of itemEffects){
    if(p[key]>t)add(key,label+' '+left(p[key]),gear(base,upgrade),p[key],'',negative)
  }
  function shieldEffect(key,name,item,amount,after){
    const end=p[key]
    if(!(end>t+1e-8)||!(amount>0||after))return
    const timer=tenthsLeft(end,t)+'s'
    const label=[name+' · '+timer,amount>0?Math.ceil(amount)+' shield':after]
    list.push({key,name:item.name,icon:item.icon,detail:item.detail,end,timer,label})
  }
  // Ardent Dominion keeps its speed boost even after the shield breaks.
  shieldEffect('manaShieldUntil','Mana Shield',gear(1227),p.manaShield,'+30% move')
  if(p.imperil>t){
    const item=itemIndex.get(p.imperilItem)
    const name=item?.name||'Blazing Cape, Mortal Punisher or Venomous Staff'
    const priority=p.wounded>t?' The stronger Wounded effect takes priority.':''
    const detail='Healing received is reduced by 35%.'+priority+recovery
    timed('imperil','Imperil',{name,icon:item?.icon||gear(11210).icon,detail},'',true)
  }
  if(p.rescue>0&&p.rescueUntil>t){
    const owner=p.rescuer&&p.rescuer!==p?p.rescuer.hero.name+'’s':'Your'
    const total=p.rescueCapacity??p.rescue
    const detail=owner+' '+Math.ceil(total)+'-point shield has absorbed '+Math.round(total-p.rescue)+
      ' damage. Expires in '+tenthsLeft(p.rescueUntil,t)+'s.'
    add('rescue','Rescue · '+Math.ceil(p.rescue)+' shield',roaming(p.rescueItem??1724,detail),p.rescueUntil)
  }
  const tether=linkPartner(g,p)
  if(tether){
    const {owner,link,distance,warning}=tether,team=teamHealing(g,p.team)
    const estimates=[owner,link.ally].map(h=>{
      const row=team?.get(h)?.rows.find(r=>r.key==='starburst')
      return h.hero.name+' · '+(row?pulseEstimate(row):'0 HP')
    })
    const risk=!g.replay&&linkRisk(link,team?.get(owner))
    const detail=(risk?risk+'. ':'')+distance.toFixed(1)+' / '+linkRange+' units. '+estimates.join('. ')+
      '. Hero combat reduces recovery by 80% for 1s.'
    list.push({...roaming(link.item??1747,detail),key:'starburst',label:'Starburst ×'+link.left+(warning?' · Move closer':''),
      timer:'×'+link.left,end:linkEnd(link),style:'effectStatus heal'})
  }
  if(p.rallyUntil>t){
    const speed=Math.round(100*rallySpeed(p,t)),peak=Math.round(100*p.rallyPeak)
    const full=p.rallyFrom+rallyRamp
    const detail=rallyInCombat(p)?'Hero combat set your movement bonus to 20% until Rally ends.':
      (t<full?'Accelerating to +'+peak+'% in '+tenthsLeft(full,t)+'s. ':'At full speed. ')+
      'You keep the boost outside the circle. Hero combat sets your bonus to 20%.'
    timed('rallyUntil','Rally +'+speed+'% ·',roaming(p.rallySource,detail))
  }
  if(p.mirror?.end>t){
    const {item,end,next}=p.mirror
    const pulses=Math.round((end-next)/mirrorInterval)
    const detail=(pulses?'Next sweep in '+tenthsLeft(next,t)+'s. ':'Final sweep. ')+
      'Each sweep hits once per enemy for 3% of current HP. '+(p.mirror.hit?'Enemies hit stay revealed.':'Miss every enemy to recover 75% of the cooldown.')
    add('mirror',pulses?'Mirror Domain ×'+pulses:'Mirror Domain',roaming(item,detail),end)
  }
  if(p.mirrorRevealedUntil>t){
    const slow=p.mirrorUntil>t?Math.round(p.mirrorRate*100):0
    const detail='Enemies can see you through brush and stealth until the field fades.'+
      (slow?' Movement speed reduced by '+slow+'% for '+tenthsLeft(p.mirrorUntil,t)+'s.':'')
    const label='Revealed '+left(p.mirrorRevealedUntil)+(slow?' · Slow '+slow+'%':'')
    add('mirrorRevealedUntil',label,roaming(p.mirrorSource,detail),p.mirrorRevealedUntil,'',true)
  }
  timed('guardUntil','Intimidate',common('intimidate'))
  timed('weakenedUntil','Weakened',source('Intimidate','skills/common-intimidate','Deal '+(p.weakness??.25)*100+'% less damage.'),'',true)
  if(p.hp&&windSpeed(p,t))add('wind','Divine Wind',gear(1426))
  const exposed=p.hiddenUntil>t&&!g.concealed(p,1-p.team)
  const reveal=!exposed&&p.detected?tenthsLeft(shadowRemaining(p,t),0)+'s':null
  const warning=exposed?'Visible to enemies':reveal?'Revealed in '+reveal:
    ['','Shadow nearby','Shadow close','Shadow very close'][shadowThreat(g,p)]
  if(warning)list.push({...shadow,key:'warning',label:warning,style:'danger',negative:true,timer:reveal})
  if(p.hp&&p.defenseItems?.has(1337))add('revive','Revive · '+sanctuaryStatus(p,t),gear(1337))
  if(p.tempestUntil>t)add('tempest','Tempest ×'+p.tempestCount+' · '+left(p.tempestUntil),gear(1159),p.tempestUntil)
  if(p.lightShield>0)shieldEffect('lightUntil','Firstlight',gear(1353),p.lightShield)
  if(p.iceBarrier>0)shieldEffect('iceUntil','Ice Armor',gear(1341,1351),p.iceBarrier)
  if(p.excaliburUntil>t)add('excalibur','Excalibur ×'+p.excaliburStacks+' · '+left(p.excaliburUntil),gear(1728),p.excaliburUntil)
  if(p.purgeUntil>t)add('purge','Purge ×'+p.purgeStacks+' · '+left(p.purgeUntil),gear(1727),p.purgeUntil)
  if(p.master?.until>t)add('master','Savagery '+left(p.master.until),gear(p.master.scar?13310:p.master.arcane?1236:1134),p.master.until)
  if(p.sparks)add('spark','Spark '+p.sparks+'/3',gear(1135))
  function healingItem(key,id,heal){
    if(!(heal?.end>t))return
    const {end,rate}=heal,timer=tenthsLeft(end,t)+'s',item=gear(id)
    const perSecond=Math.round(rate*recoveryRate(p,t))
    const label='+'+remainingHP(key)+' HP · '+timer
    const detail='Recovering '+perSecond+' HP per second at your current healing rate. '+item.detail
    list.push({key,name:item.name,icon:item.icon,detail,end,timer,label})
  }
  healingItem('punisher',11210,p.punisherHeal)
  if(p.veil)add('veil','Mist Veil '+Math.ceil(p.veil),gear(1335))
  if(p.fearlessUntil>t)add('fearless','Fearless ×'+p.fearless,gear(1338),p.fearlessUntil)
  healingItem('guardian',1347,p.guardHeal)
  if(p.jungle?.limit){
    const item=p.bag.map(i=>items[i]).find(i=>i.jungle)
    if(item){
      const {amount,stat,tier}=p.jungle
      const bonus={attack:'physical attack',health:'max HP',magic:'magic attack'}[stat]
      const extra=tier===3?' and 0.2% cooldown reduction':''
      add('hunter','Hunter '+p.hunts+'/'+p.jungle.limit,{...item,
        detail:'Each nearby monster kill adds '+amount+' '+bonus+extra+'. Your hits burn monsters and enemy heroes for 2s.'})
    }
  }

  // Outgoing effects follow the hero's kit. Incoming marks keep the
  // originating skill, even if the hero has since left the player's sight.
  timed('charge','Charge',skill(166,0))
  if(p.holyMark?.until>t)add('holyMark','Holy Mark '+left(p.holyMark.until),{...skill(166,0),
    detail:'Arthur’s hits deal extra magic damage equal to 1% of your max HP. Arthur and his allies move 10% faster near you.'},
    p.holyMark.until,'',true)
  timed('whirlUntil','Whirl',skill(166,1))
  timed('nextBolt','Extra bolt',extraBolt)
  if(p.vaultSpeed>t)timed('vaultSpeed','Attack speed +'+Math.round(p.vaultBoost*100)+'%',skill(174,2))
  // Both timers can run together after an early reveal. Keep the
  // speed-up arrows distinct from the blue Shadow icon on small screens.
  if(p.fadeSpeed>t)timed('fadeSpeed','Move speed',{...shadow,icon:skill(153).icon,
    detail:'Entering Shadow grants +'+Math.round(100*chaseBonus(p))+'% movement speed for 5s, even if you leave stealth early.'})
  if(p.shadowSpeed>t)timed('shadowSpeed','Attack speed',{...shadow,
    detail:'Leaving Shadow grants +'+Math.round(100*shadowAttackSpeed(p))+'% attack speed for 5s.'})
  timed('winds','Protecting Winds',skill(174,1))
  if(p.breeze>t){
    const timer=tenthsLeft(p.breeze,t)+'s',speed='+'+qiaoActions.haste.rate/100+'% speed'
    list.push({...skill(106),key:'breeze',label:speed+' · '+timer,timer,end:p.breeze,style:'',negative:false})
  }
  if(p.dagger?.until>t){
    const {until,triggered}=p.dagger,timer=impactCountdown(until,t)
    const stun=triggered?'The mark has spent its stun.':'Gao’s next hit can stun you with a basic attack, Split or Strike.'
    const slow=slingSlow(p,t)
    const movement=slow?' Slow now '+protectionPercent(slow)+' · '+tenthsLeft(p.daggerSlow,t)+'s left.':''
    const loss=slingBurst(p.dagger,p.max,p.hp)
    const burst=Number.isFinite(loss)?' At your current HP, the burst deals '+Math.round(loss)+' physical damage before defenses.':''
    const detail=stun+movement+burst+' Purify removes the dagger.'
    list.push({...skill(153,1),key:'dagger',label:'Sling '+timer,detail,end:until,timer,style:'danger',negative:true})
  }
  const penaltyMagic=captivatePenalty(p,t)
  if(penaltyMagic)add('captivated','Captivate −'+penaltyMagic+' · '+left(p.captivated),{
    ...skill(109),detail:stackReadout(p,t,'captivated')+'. Each stack removes '+p.resistPerStack+
      ' magic defense. Daji’s skill hits refresh the effect for 3s.'
  },p.captivated,'',true)
  if(p.mark?.until>t&&p.mark.left)add('mark','Golden Cudgel ×'+p.mark.left,skill(167,2),p.mark.until,'',true)
  if(id===537){
    timed('thunderHit','Enhanced',skill(id))
    if(p.rising>t){
      const bolts=boltCount-(p.thunderCast?.fired??0)
      const label=bolts?bolts+(bolts===1?' bolt left':' bolts left'):'Landing'
      const detail='Lightning prioritizes heroes in the blue circle. The gold circle shows where you’ll land if you stop moving.'
      add('rising',[label,Math.ceil(p.shield)+' shield'],{...skill(id,2),detail},p.rising)
    }else if(p.shield>0){
      const echo=p.thunderShieldSource===2
      shieldEffect('shieldUntil',echo?'Echo':'Thunderblaze',skill(id,echo?2:0),p.shield)
    }
    if(g.canRecast(p,0)||g.canRecast(p,1))add('free','Free cast',skill(id))
  }
  if(id===129){
    if(p.rageEnd>t)add('rage','Rage '+p.rage+'/6 · '+left(p.rageEnd),stacked(id,'rage'),p.rageEnd)
    if(p.outburst>t){
      const strength=p.intensity===1?'Full strength':'Half strength'
      const detail=strength+' · '+outburstDetails(p,t,p.intensity).join(' · ')+'. Applies to attacks against non-structures.'
      timed('outburst','+'+200*p.intensity+'% attack speed ·',{...skill(id,1),detail})
    }
    timed('fury','Fury',skill(id,2))
  }
  if(id===193){
    timed('summoning','Summoning',skill(id,2))
    timed('armorUntil','Armor',skill(id,2))
    if(p.brand>t){
      const bonus=protectionPercent(p.brandRate)
      timed('brand','Vortex Brand',{...skill(id,0),detail:'Attack speed and movement speed +'+bonus+' after catching the blade.'})
    }
    timed('empowered','Dash',skill(id,1))
  }
  if(id===114){
    timed('slam','Slam',skill(id,0))
    if(p.overcharge>t){
      const speed='Speed +'+Math.ceil(100*mechSpeed(p,t))+'%'
      add('overcharge',p.shield>0?[speed,'Shield '+Math.ceil(p.shield)]:speed,skill(id,0),p.overcharge)
    }
    if(p.mechSpin){
      const {start,count}=p.mechSpin,end=p.mechSpin.end??start+spinEnd,timer=impactCountdown(end,t)
      const next=count>=spinTicks?'All pulses sent.':slowingPulse(count)?'The next pulse slows enemies.':'The next pulse deals damage only.'
      const info=skill(id,2)
      list.push({...info,key:'mechSpin',label:'Spin '+timer,end,timer,detail:next+' '+info.detail})
    }
  }
  if(p.hp&&p.stoneUntil>t&&!(p.petrifiedUntil>t)){
    const timer=impactCountdown(p.stoneUntil,t)
    list.push({...skill(117),key:'stoneUntil',end:p.stoneUntil,timer,label:'Petrify immunity · '+timer,
      detail:'Wuyan cannot petrify you again until this timer ends. Her hits still deal damage and can slow you.'})
  }
  if(id===117){
    if(p.hp&&p.earth>t){
      const current=earthLeft(p),full=Math.ceil(earthShield(p)),passive=skill(id)
      const timer=current<full?impactCountdown(p.earth,t):''
      const label=timer?'Earth shield '+current+' · '+timer:'Earth shield '+current
      list.push({...passive,key:'earth',label,timer,end:timer?p.earth:undefined,
        detail:'Earth shield refills to '+full+' every 3s. The spin shield absorbs damage first. Each enemy hero can be petrified once every 8s.'})
    }
    if(p.hurricane){
      const label=['Speed +'+Math.round(100*spinSpeed(p))+'%','Spin shield '+Math.ceil(p.spinBarrier||0)]
      const info=skill(id,2)
      add('hurricane',label,{...info,detail:spinCount(p)+' of '+spinStacks+' stacks. The spin shield expires when the spin ends. '+info.detail},p.hurricane.end)
    }
    timed('hammer','Hammer',skill(id,0))
  }
  if(id===112){
    const firing=p.swingMotion?.strafe!=null&&p.action==='Atk3'
    // A continuation can start on the last tick and release after the old
    // timer expires. Preserve its count only while the shot is still pending.
    const pending=!p.hits&&p.swingMotion?.first>t&&g.shots.find(s=>s.u===p&&s.launch)
    const count=pending?pending.launch.stage-1:p.hits||0
    const progress=firing?'Firing '+(p.swingMotion.pulse+1)+'/3':'Barrage '+count+'/4'
    const label=barrageReady(p,t)?'Suppressive Fire':progress
    const end=p.barrageUntil
    add('barrage',end>t?label+' · '+left(end):label,skill(id),end||undefined)
    const ship=g.airships.findLast(a=>a.u===p&&a.until>t)
    if(ship){
      const scans=scansLeft(ship)
      const next=ship.next>t?'Next scan in '+impactCountdown(impactTime(t,ship.next-t),t):'Scanning'
      const detail=scans?next+' · '+scans+(scans===1?' scan left.':' scans left.')+
        ' Each target can be marked every '+airSupport.repeat+'s. Bombs land after '+airBomb.delay+'s and slow enemies by '+
        ordnanceSlow('air',ship.rank)*100+'% for '+ordnanceDuration('air')+'s.':
        'No more scans. The airship still grants vision. Marked bombs can still land.'
      add('airSupport','Air Support '+left(ship.until),{...skill(id,2),detail},ship.until)
    }
  }
  if(p.oak)add('oak','Oak Bolt '+percentCharged((t-p.oak.start)/(p.oak.release-p.oak.start))+'%',skill(174,0))
  if(id===105){
    if(p.spirit>0){
      const resist='Damage −'+Math.floor(spiritReduction(p)*1000)/10+'%'
      const speed=spiritSpeed(p)
      add('spirit',speed?[resist,'Attack speed +'+100*speed+'%']:resist,skill(id),null,'effectStatus',false,'status-10501')
    }
    if(p.tremor)add('tremor','Tremor '+(p.tremor.stage+1)+' / 3 · '+movement,skill(id,2))
    if(heavyReady(p))add('heavy','Heavy strike ready',skill(id,0))
  }
  if(p.thrustUntil>t)timed('thrustUntil','Slow −'+protectionPercent(thrustSlow),
    {...skill(538),name:'Ying · Devastation',detail:'The last spear thrust slows you for up to 0.5s.'},'',true)
  if(id===538){
    const peace={...skill(id),name:'Peacemaker',detail:'The spinning attack grants a shield for 2s and extra movement speed for 1s.'}
    shieldEffect('shieldUntil','Peacemaker',peace,p.shield)
    if(p.peaceUntil>t)timed('peaceUntil','Move +'+Math.round(peaceMove(p)),peace)
    if(p.wildUntil>t)timed('wildUntil','Damage −'+protectionPercent(wildfireGuard(p)),
      {...skill(id),name:'Wildfire',detail:'Cross terrain with +'+protectionPercent(wildfireMove)+' movement speed and reduced damage for 0.8s.'})
    if(p.starGuard>t)add('starGuard','Damage −'+Math.round(starReduction(p.ranks[2])*100)+'% · '+left(p.starGuard),skill(id,2),p.starGuard)
    const count=spearCount(p,t),form=spearForms[count]
    if(form)add('will',count+' · '+form.name+' '+left(p.willUntil),skill(id),p.willUntil,'spear',false,'status-53809')
    if(p.chargingAt!=null){
      const value=percentCharged(chargeLevel(p,t))+'%',timer=chargeRemaining(p,t)
      list.push({...skill(id,1),key:'chargeLevel',end:p.chargingAt+chase.hold,
        detail:'Movement speed +'+protectionPercent(chargeSpeed(p,t))+'. Release to dash. The charge meter shows damage and reach.',
        label:['Charge '+value,'Auto in '+timer],timer:value==='100%'?timer:value})
    }
  }
  if(id===123&&p.hp&&soulActive(p,t)){
    const row=(pendingHealing??=healingForecast(p,t,g))?.rows.find(r=>r.key==='soulUntil')
    const end=row?.at??p.soulUntil,timer=impactCountdown(end,t)
    const label=[Math.ceil(p.shield)+' shield']
    let detail='Shield expires in '+tenthsLeft(p.soulUntil,t)+'s.'
    if(row){
      const hp=Math.round(row.first),cost=Math.round(row.cost)
      label.push((hp?'+'+hp+' HP':'−'+cost+' shield')+' in '+timer)
      detail+=' Next conversion spends '+cost+' shield for '+hp+' HP. '+Math.round(row.hp)+
        ' HP expected over '+row.left+(row.left===1?' conversion.':' conversions.')+' Damage can reduce the amount.'
    }else label.push('Expires in '+timer)
    list.push({...skill(id,1),key:'soulUntil',label,end,timer,detail})
  }
  const phase=leapPhase(p,t)
  if(phase){
    const info=skill(123,2)
    list.push({...info,key:'leap',label:phase.label+' in '+phase.timer,end:phase.end,timer:phase.timer})
  }
  if(p.arena?.until>t){
    const defense=arenaDefense(p,t)
    add('arena',(defense?'Defenses +'+defense:'Outside ring')+' · '+left(p.arena.until),skill(123,2),p.arena.until)
  }
  if(id===166&&p.hp>0&&p.hp<p.max&&vanguardBoosted(p,t))
    add('vanguard','2× Heal · '+vanguardWait(p,t).toFixed(1)+'s',skill(id),null,'effectStatus heal')
  if(id===152&&p.hp){
    const fired=iceShots(p,t)%3
    const pending=!fired&&g.shots.find(s=>s.u===p&&s.launch&&!s.ice&&s.launch.stage%3===2)
    const count=pending?1:fired,end=fired?p.icicleUntil:null
    const {amount,wait}=shieldStatus(p,t)
    const labels=[amount?'Shield '+amount+(wait?' · '+wait+'s':''):'Shield in '+wait+'s']
    if(count)labels.push((count===2?'Icicles ready':'Icicles 1 / 3')+(end?' · '+left(end):''))
    add('heart',labels,skill(id),end,'effectStatus frozenHeart')
  }
  if(id===184&&p.hp&&p.hymnReady>t){
    const passive=skill(id)
    const row=p.hymn>t&&healingForecast(p,t,g)?.rows.find(r=>r.key==='hymn')
    if(row){
      const speed=Math.round(hymnHaste(p,t)*1000)/10
      const detail=pulseEstimate(row)+' expected over '+row.left+' remaining pulse'+(row.left===1?'':'s')+
        '. The speed bonus fades. Ready again in '+left(p.hymnReady)+'.'
      list.push({...passive,key:'hymn',label:['Speed +'+speed+'%','Heal ×'+row.left],detail,
        end:p.hymn,timer:'×'+row.left,style:'effectStatus heal'})
    }else add('hymn','Passive in '+left(p.hymnReady),passive,p.hymnReady)
  }
  if(p.songEnd>t||p.tuneEnd>t){
    const labels=[]
    if(p.songEnd>t)labels.push('Hymn '+left(p.songEnd))
    if(p.tuneEnd>t)labels.push('Tune '+left(p.tuneEnd))
    const info=labels.length===1?skill(184,p.songEnd>t?0:2):
      source('Cai Yan · Hymn and Tune','skills/184-0','Heal nearby allies. Tune of Tranquility also protects the ally with the lowest HP.')
    const values=songStats(p,t).map(([name,value])=>name+' · '+value+'.')
    const detail=values.length?values.join(' ')+' Healing shown before modifiers.':info.detail
    add('song',labels,{...info,detail},Math.max(p.songEnd||0,p.tuneEnd||0),'bow song')
  }
  const pulses=alliedSong(g,p)
  if(pulses){
    const labels=pulses.map(r=>r.label+' ×'+r.left)
    const detail=pulses.map(r=>r.label+' could restore '+r.total+' HP, including '+r.amount+
      ' HP in '+tenthsLeft(r.next,t)+'s.').join(' ')+' Tune checks the lowest HP percentage every half second.'
    const icon=pulses[0].label==='Hymn'?0:2
    list.push({...skill(184,icon),key:'allySong',name:'Cai Yan · Healing pulses',detail,label:labels,
      end:Math.max(...pulses.map(r=>r.end)),timer:'×'+pulses.reduce((sum,r)=>sum+r.left,0),style:'bow song'})
  }
  if(p.wardEnd>t&&id!==184)add('ward','Defense +'+Math.round(p.ward),skill(184,2),p.wardEnd)
  if(p.bomb?.until>t){
    const {damage,slow,until}=p.bomb
    const detail=`Move away from allies. The blast deals ${Math.round(damage)} magic damage before defenses and slows by ${Math.round(slow*100)}% for 2s. Purify or death triggers it immediately.`
    const advice=bombAdvice(g,p)
    const timer=impactCountdown(until,t)
    list.push({...skill(118,0),key:'timeBomb',label:(advice??'Time Bomb')+' · '+timer,detail,end:until,timer,
      style:advice?'danger':'',negative:true})
  }
  if(p.lapseSlow>t)add('lapseSlow','Slow −'+Math.round(100*lapseRate)+'% · '+left(p.lapseSlow),skill(118,2),p.lapseSlow,'',true)
  else if(p.timeSlow>t)add('timeSlow','Slow −'+Math.round(p.timeRate*100)+'% · '+left(p.timeSlow),skill(118,0),p.timeSlow,'',true)
  if(p.flux?.until>t+1e-8){
    const {speed,rate,until,damage=0}=p.flux
    const info=skill(118,1),timer=tenthsLeft(until,t)+'s',hp=remainingHP('flux')
    const effect=speed&&rate?'Gain '+speed+' movement speed for 2s, then recover '+
      Math.round(100*rate)+'% of HP lost before healing modifiers.':info.detail
    const detail=Math.round(damage)+' HP lost after shields. '+(hp?'':'0 HP expected. ')+effect
    const title='Time Flux · '+timer
    list.push({...info,key:'flux',label:hp?[title,'+'+hp+' HP']:title,detail,end:until,timer,style:'bow'})
  }
  if(p.hourglass>t+1e-8){
    const timer=tenthsLeft(p.hourglass,t)+'s'
    list.push({...skill(118),key:'hourglass',label:'Speed +'+Math.round(hourglassSpeed(p))+' · '+timer,end:p.hourglass,timer})
  }
  if(p.frostEnd>t){
    const move=protectionPercent(frostPenalty(p,t)),attack=protectionPercent(frostAttackPenalty(p,t))
    const detail='Movement speed −'+move+'. Attack speed −'+attack+'. Both penalties fade until Chill ends.'
    const timer=tenthsLeft(p.frostEnd,t)+'s'
    list.push({...skill(152),key:'chill',label:'Chill '+timer,detail,timer,end:p.frostEnd,style:'',negative:true})
  }
  if(id===167){
    timed('empowered','Staff ready',skill(id))
    // A block spends the guard but leaves the original haste running.
    // Keep the same touch target while its timer changes to the bonus.
    if(p.shroud>t||p.shroudSpeed>t){
      const guard=p.shroud>t,end=guard?p.shroud:p.shroudSpeed
      const speed=Math.round(shroudHaste*100)+'%',time=tenthsLeft(end,t)+'s'
      const haste=p.shroudSpeed>t?' Speed +'+speed+' for '+tenthsLeft(p.shroudSpeed,t)+'s.':''
      const detail=guard?'Block one enemy skill to gain brief immunity and a shield.'+haste:
        'Block used. The movement speed bonus remains.'
      list.push({...skill(id,0),key:'shroud',end,detail,timer:guard?time:speed,
        label:(guard?'Block':'Speed +'+speed)+' · '+time})
    }
    if(p.leapSpeed>t){
      const end=p.leap?impactTime(t,p.leap.start+vaultDuration-t):p.leapSpeed
      const speed=Math.max(1,Math.round(100*vaultHaste(p,t)))+'%',time=tenthsLeft(end,t)+'s'
      const detail=p.leap?'Attack or cast to land early. You keep the fading movement speed bonus.':
        'The movement speed bonus fades after landing.'
      list.push({...skill(id,1),key:'leapSpeed',end,detail,timer:p.leap?time:speed,
        label:(p.leap?'Vault':'Speed +'+speed)+' · '+time})
    }
  }
  if(id===169){
    const count=bowStacks(p,t)
    if(count)add('shot',(count===3?'Triple Shot':count+' / 3')+' · '+left(p.chastiseUntil),
      stacked(id,'shot'),p.chastiseUntil,'bow',false,'status-16901')
    if(p.multi>t)add('multi','Volley '+left(p.multi),skill(id,0),p.multi,'effectStatus',false,'status-16911')
  }
  if(p.volley?.left)add('arrows',arrowCount(p.volley.left),skill(110,2),burstDeadline(p.volley),'bow')
  if(p.wingSpeed>t||id===110&&p.wingSpeed&&p.shield>0){
    const shield=p.shield>0?Math.ceil(p.shield)+' shield':''
    const timer=p.wingSpeed>t?tenthsLeft(p.wingSpeed,t)+'s':''
    const label=[shield,timer&&'Speed '+timer].filter(Boolean)
    add('wingSpeed',label,skill(110,1),timer?p.wingSpeed:undefined)
  }
  if(beamGuard(p,t)){
    const detail=p.beam>t?'Stopping the beam keeps this shield.':'The shield stays active after you stop firing.'
    shieldEffect('shieldUntil','Control immunity',{...skill(142,2),
      detail:detail+' Its control immunity ends when the shield breaks or expires.'},p.shield)
  }
  if(p.blazeUntil>t)add('blaze','Speed +'+protectionPercent(blazeSpeed(p.blaze)),skill(142),p.blazeUntil,'effectStatus',false,'status-14202')
  if(p.burningUntil>t)add('burning','Burning ×'+p.burning,skill(142),p.burningUntil,'effectStatus',true,'status-14202')
  if(onPath(g,p))add('path','Shadow Path '+left(g.paths[p.team].until),
    source('Shadow Vanguard','map-shadow','On the path, take '+protectionPercent(pathReduction)+' less physical and magic damage and deal '+protectionPercent(pathBonus)+' more damage to structures.'),g.paths[p.team].until)
  if(p.hp)timed('healSpeed','+15% speed',common('heal'),'heal')
  if(p.recoverUntil>t||p.dewUntil>t||p.sharedDewUntil>t){
    const forecast=healingForecast(p,t,g)
    function healing(key,label,detail){
      if(!(p[key]>t))return
      const row=forecast?.rows.find(r=>r.key===key)
      const estimate=row?' '+pulseLabel(row.left)+' · '+pulseEstimate(row)+' expected. Next pulse in '+
        tenthsLeft(impactTime(t,row.next-t),t)+'s.':''
      const dew=key!=='recoverUntil'
      timed(key,label,source(dew?'Healing Dew':'Recovery',dew?'skills/dew':'skills/recovery',detail+estimate),dew?'heal dew':'')
    }
    healing('recoverUntil','Recovery','Regenerate health and mana over 5s. Incoming hits interrupt recovery.')
    healing('dewUntil','Dew','Restore health and mana over five pulses. Damage from enemy heroes or structures interrupts healing.')
    healing('sharedDewUntil','Shared','Roaming equipment shares 60% of the recovery with you. Incoming hits do not interrupt it.')
  }
  return list
}
