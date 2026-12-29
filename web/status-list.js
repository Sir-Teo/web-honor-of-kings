import {boltCount} from './millennium-echo.js'
import {daybreakBonus,daybreakSpeed} from './daybreak.js'
import {rangePoints} from './movement.js'
import {skyReduction,maimUntil,maimReduction} from './sky.js'
import {linkPartner,linkEnd,linkRange,linkRisk} from './starburst.js'
import {teamHealing,healingForecast,pulseEstimate} from './recovery.js'
import {awakeningStatus,boltInterval,shieldDelay} from './awakening.js'
import {nearbyBomb,bombAdvice} from './bomb-safety.js'
import {impactTime,secondsLeft,tenthsLeft,impactCountdown,pulseLabel} from './match-clock.js'
import {spinEnd} from './mech-timing.js'
import {cooldownFactor,azureActive,azureMana,azureReduction} from './skill-cooldown.js'
import {campPenalty} from './traits.js'
import {crimsonDamage,crimsonSlow} from './crimson.js'
import {invading,junglePenalty,guardEnd} from './jungle-guard.js'
import {reignDamage,reignSpeed} from './river-rewards.js'
import {arrowCount} from './skill-form.js'
import {burstDeadline} from './recast.js'
import {chargeRemaining,chase} from './ying-timing.js'
import {starReduction} from './starburn.js'
import {heroes,skillImage} from './heroes.js'
import {passives} from './passives.js'
import {outburstDetails} from './skill-details.js'
import {stackReadout} from './passive-details.js'
import {items,itemEffectNotes} from './equipment.js'
import {mirrorInterval,pickupRemaining,rallySpeed,rallyInCombat,rallyRamp} from './roaming.js'
import {commonSkills} from './common.js'
import {shadowThreat} from './shadow-warning.js'
import {shadowRemaining,shadowInfo} from './gao.js'
import {fountainSpeed} from './fountain.js'
import {protectionPercent,towerPenalty,towerGuidance} from './structures.js'
import {vanguardBoosted,vanguardWait} from './arthur.js'
import {sprintSpeed} from './movement.js'
import {windSpeed} from './boots.js'
import {sanctuaryStatus} from './sanctuary.js'
import {mechSpeed} from './liu-shan.js'
import {spinSpeed} from './wuyan.js'
import {barrageReady} from './luban.js'
import {airBomb,scansLeft} from './projectiles.js'
import {heavyReady,spiritReduction,spiritSpeed} from './lian-po.js'
import {arenaDefense,leapPhase,soulActive} from './lu-bu.js'
import {shroudHaste,vaultHaste,vaultDuration} from './wukong.js'
import {frostPenalty,shieldStatus} from './zhaojun.js'
import {stacks as bowStacks} from './hou-yi.js'
import {chargeLevel,spearForms,spearCount} from './ying.js'
import {onPath} from './shadow.js'
import {captivatePenalty} from './daji.js'
import {hourglassSpeed} from './sun-bin.js'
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
  if(slot!=null&&!castLock&&!g.input.cancel&&p.hp&&p.cd[slot]<=t&&p.mana>=p.hero.cost[slot]){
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
  if(p.hp&&p.sharedAura){
    const guardian=p.sharedAura==='Guardian'
    const item=itemIndex.get(guardian?1714:1711)
    add('sharedAura',guardian?'Defense +'+Math.round(p.auraDefense):'Attack speed +'+p.auraSpeed+'%',{
      name:item.name+' · Shared aura',icon:item.icon,
      detail:guardian?
        'Nearby ally grants +'+Math.round(p.auraDefense)+' physical and magic defense and restores '+Number((100*p.auraRegen).toFixed(2))+'% max HP every 5s.':
        'Nearby ally grants +'+p.auraSpeed+'% attack speed and '+p.auraSpeed*.75+'% cooldown reduction and restores '+p.auraMana+' mana every 5s.'
    },null)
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
    const mana=p.maxMana?' Restore '+Number((p.maxMana*azureMana).toFixed(2))+' extra mana per second.':''
    const detail='Cooldown reduction +'+protectionPercent(azureReduction)+'. Effective bonus +'+
      protectionPercent(gain)+' · '+protectionPercent(total)+' total (40% cap).'+mana
    timed('azure','Azure',source('Azure Golem','map-golem',detail),'azure')
  }
  timed('crimson','Crimson',source('Crimson Golem','map-golem','Basic hits slow by 15% per stack, up to two stacks. Deal '+crimsonDamage(p.level)+' true damage per second for 2s, doubled against monsters.'),'crimson')
  const campSlow=campPenalty(p,t)
  if(campSlow){
    const name=p.campSource==='boar'?'Tusked Boar':'Lizard'
    add('campSlow','Slow −'+protectionPercent(campSlow)+' · '+left(p.campSlow),
      source(name,'map-wild','Movement speed −5% per stack for 2s. Stacks up to 3 times.'),p.campSlow,'',true)
  }
  if(p.chill>t+1e-8)add('crimsonSlow','Slow −'+protectionPercent(crimsonSlow(p))+' · '+left(p.chill),
    source('Crimson Golem','map-golem','Crimson slows you by 15% per stack, up to two stacks.'),p.chill,'',true)
  if(p.burn?.left){
    const end=p.burn.next+(p.burn.left-1)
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
    const speed=p.darkReign?' Move speed +'+Math.round(100*reignSpeed(p,t))+'% (10% in combat, 15% outside).':''
    timed('reign','Reign',source(p.darkReign?'Dark Tyrant':'Tyrant',p.darkReign?'notify-tyrant-dark':'notify-tyrant',
      'Every 3s a hit chains lightning to up to 3 targets. Deals '+reignDamage(p,true)+' magic damage to heroes and '+reignDamage(p,false)+' to other units.'+speed),'reign')
  }
  const storm=awakeningStatus(p,t)
  if(storm)timed('stormUntil','Storm',source('Tempest Dragon','notify-storm',
    `Shield ${storm.shield}. Lightning · ${storm.bolt}. Shield refills after ${shieldDelay}s out of combat. Bolts slow and deal true damage every ${boltInterval}s. Heroes lose 5% of max HP, minions and monsters 20%.`),'stormUntil')
  if(p.primalUntil>t){
    const dark=!p.primalEarly
    timed('primalUntil','Primal Bond',source(dark?'Dark river boss':'River boss',
      'notify-'+(p.primalSource||'overlord')+(dark?'-dark':''),
      'Deal '+(dark?60:50)+'% less damage to river bosses, including Smite.'),'primalUntil',true)
  }
  for(const key of ['pitSunder','pitWeakness']){
    if(!(p[key]>t))continue
    const overlord=p[key+'Source']==='overlord',sunder=key==='pitSunder'
    timed(key,sunder?'Defense −20%':'Damage −15%',source(
      overlord?'Shadow Overlord':'Dark Tyrant',overlord?'notify-overlord-dark':'notify-tyrant-dark',
      sunder?'Physical and magic defense are reduced by 20%. Further hits refresh the duration.':
        'Deal 15% less physical and magic damage after the slam.'),'',true)
  }
  const recovery=p.wounded>t||p.imperil>t?' Current healing is '+Math.round(100*recoveryRate(p,t))+'% of normal.':''
  if(p.wounded>t)timed('wounded','Wounded',source('Tempest Dragon','notify-storm','Healing received is reduced by 50%.'+recovery),'wounded',true)
  timed('dread','Dread',skill(110,2),'dread',true)
  timed('legacyUntil','Legacy',skill(537,2),'legacyUntil')
  timed('enchant','Enchant',skill(123),'enchant')
  timed('hiddenUntil','Stealth',shadow,'hiddenUntil')
  timed('fade','Fade',shadow,'fade')
  for(const [key,label] of [['smiteSpeed','+30%'],['smiteSlow','−30%']]){
    if(p[key]>t+1e-8)add(key,label+' speed · '+Number(tenthsLeft(p[key],t))+'s',
      {...common('smite'),name:'Smite Aura'},p[key],'bow '+key,key==='smiteSlow')
  }
  const boost=p.baseGuardUntil>t?fountainSpeed(p,t):0
  if(boost)add('baseGuardUntil','Base Guard +'+Math.ceil(boost*100)+'% · '+left(p.baseGuardUntil),
    source('Fountain','guard-blue','Gain extra movement speed on respawn. The bonus fades as you leave the base.'),p.baseGuardUntil,'bow')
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
    const detail=pulses?'Nearby enemies stay revealed. '+pulses+' more damage '+(pulses===1?'pulse.':'pulses.'):
      'Nearby enemies stay revealed until the field fades. All damage pulses have fired.'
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
  const warning=p.hiddenUntil>t&&!g.concealed(p,1-p.team)?'Visible to enemies':
    p.detected?'Revealed in '+secondsLeft(shadowRemaining(p,t))+'s':
    ['','Shadow nearby','Shadow close','Shadow very close'][shadowThreat(g,p)]
  if(warning)add('warning',warning,shadow,null,'danger',true)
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
  timed('nextBolt','Extra bolt',skill(174,1))
  timed('vaultSpeed','Attack speed',skill(174,2))
  timed('shadowSpeed','Attack speed',shadow)
  timed('winds','Protecting Winds',skill(174,1))
  timed('breeze','Encouraging Thoughts',skill(106))
  if(p.dagger?.until>t){
    const {until,triggered}=p.dagger,timer=impactCountdown(until,t)
    const stun=triggered?'The mark has spent its stun.':'Gao’s next hit can stun you.'
    const detail=stun+' The dagger explodes for physical damage that increases with your missing HP. Purify removes the dagger.'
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
    timed('brand','Vortex Brand',skill(id,0))
    timed('empowered','Dash',skill(id,1))
  }
  if(id===114){
    timed('slam','Slam',skill(id,0))
    if(p.overcharge>t)add('overcharge','Speed +'+Math.ceil(100*mechSpeed(p,t))+'%',skill(id,0),p.overcharge)
    if(p.mechSpin)add('mechSpin','Spin '+(p.mechSpin.start+spinEnd-t).toFixed(1)+'s',skill(id,2),p.mechSpin.start+spinEnd)
  }
  if(id===117){
    if(p.hurricane)add('hurricane','Speed +'+Math.round(100*spinSpeed(p))+'% · Shield '+Math.ceil(p.spinBarrier||0),skill(id,2))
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
      const next=ship.next>t?'Next scan in '+impactCountdown(ship.next,t):'Scanning'
      const detail=scans?next+' · '+scans+(scans===1?' scan left.':' scans left.')+
        ' Bombs hit the marked spot after '+airBomb.delay+'s and slow enemies by 25–35% for 1s.':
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
  if(id===538){
    if(p.starGuard>t)add('starGuard','Damage −'+Math.round(starReduction(p.ranks[2])*100)+'% · '+left(p.starGuard),skill(id,2),p.starGuard)
    const count=spearCount(p,t),form=spearForms[count]
    if(form)add('will',count+' · '+form.name+' '+left(p.willUntil),skill(id),p.willUntil,'spear',false,'status-53809')
    if(p.chargingAt!=null){
      const value=percentCharged(chargeLevel(p,t))+'%',timer=chargeRemaining(p,t)
      list.push({...skill(id,1),key:'chargeLevel',end:p.chargingAt+chase.hold,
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
    const count=(p.hits||0)%3,{amount,wait}=shieldStatus(p,t)
    const labels=[amount?'Shield '+amount+(wait?' · '+wait+'s':''):'Shield in '+wait+'s']
    if(count)labels.push(count===2?'Icicles ready':'Icicles 1 / 3')
    add('heart',labels,skill(id),null,'effectStatus frozenHeart')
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
  if(p.lapseSlow>t)add('lapseSlow','Slow −90% · '+left(p.lapseSlow),skill(118,2),p.lapseSlow,'',true)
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
  if(p.frostEnd>t)add('chill','Chill −'+Math.ceil(100*frostPenalty(p,t))+'%',skill(152),p.frostEnd,'',true)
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
  timed('wingSpeed','Wing speed',skill(110,1))
  if(p.blazeUntil>t)add('blaze','Speed +'+2*p.blaze+'%',skill(142),p.blazeUntil,'effectStatus',false,'status-14202')
  if(p.burningUntil>t)add('burning','Burning ×'+p.burning,skill(142),p.burningUntil,'effectStatus',true,'status-14202')
  if(onPath(g,p))add('path','Shadow Path '+left(g.paths[p.team].until),
    source('Shadow Vanguard','map-shadow','Follow the path to deal 10% more damage to structures.'),g.paths[p.team].until)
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
