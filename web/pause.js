import {qiaoActions} from './assets/qiao-actions.js'
import {freeDistance} from './kaizer-motion.js'
import {skillCost} from './skill-mana.js'
import {nextRegeneration,healingForecast,pulseEstimate} from './recovery.js'
import {indicatorSlot} from './aim.js'
import {cooldownFactor} from './skill-cooldown.js'
import {invading,junglePenalty} from './jungle-guard.js'
import {nextIncome} from './passive-income.js'
import {catchUpPercent,withCatchUp} from './experience.js'
import {healthRegen,manaRegen} from './progression.js'
import {windSpeed} from './boots.js'
import {movementScale,rangePoints,bladeSpeed,bladeRested,sprintSpeed} from './movement.js'
import {reignSpeed} from './river-rewards.js'
import {rankTable} from './rank-table.js'
import {keyEditor} from './key-editor.js'
import {defense,flatPierce,percentPierce} from './mitigation.js'
import {protectionPercent,towerPenalty,defenseWarning,nextShotLabel,nextShotPower,nextDefenseFire} from './structures.js'
import {defenseAlert} from './defense-alert.js'
import {arenaDefense,leapPhase,soulActive,soulConversion,takeoffTick} from './lu-bu.js'
import {basePower,criticalRate,criticalDamage} from './strikes.js'
import {matchKeys,castMode,castOverride} from './match-keys.js'
import {shieldStatus} from './zhaojun.js'
import {healthSegments} from './health.js'
import {wheelSettings} from './wheel-settings.js'
import {propose,waitToVote} from './surrender.js'
import {xpNeeded,maxLevel} from './skill-order.js'
import {attackDrain,magicDrain,skillDrain} from './weapons.js'
import {fountainSpeed,onSpeedPlatform} from './fountain.js'
import {wingSpeed} from './garuda.js'
import {enhancedHeal,enhancedDamage,waveDamage,wavePhysical,punchInterval} from './devara.js'
import {readyState,skillSummary,liveSkillRanks,outburstDetails,commonSummary,shadowSummary} from './skill-details.js'
import {sanctuaryStatus} from './sanctuary.js'
import {armorAttack,armorBlock} from './kaizer.js'
import {shadowRank,shadowInfo} from './gao.js'
import {mechSpeed,repairAmount} from './liu-shan.js'
import {spinTicks} from './mech-timing.js'
import {earthLeft,earthShield,spinSpeed,spinCount,spinStacks} from './wuyan.js'
import {matchFields,fillPreferences,readPreference,layoutSettings} from './preferences.js'
import {attackControls} from './assets/attack-controls.js'
import {killGold} from './rewards.js'
import {songStats} from './cai-yan.js'
import {timeReduction,timeSpeed} from './sun-bin.js'
import {arcana,summary} from './arcana.js'
import {teamPickups} from './equipment.js'
import {linkPartner,linkRange,linkStart,linkRisk} from './starburst.js'
import {secondsLeft,impactCountdown,tenthsLeft} from './match-clock.js'
import {roamCooldown,pickupLimit,roamShare,roamRecipient,rallySpeed} from './roaming.js'
import {oakRelease} from './yu-timing.js'
import {yuTier,oakRate} from './consort-yu.js'
import {liveAttackInterval,attackRate,attackPenalty} from './attack-speed.js'
import {spearCount,spearForms} from './ying.js'
import {spearGuide} from './spear-guide.js'
import {vanguardHeal,vanguardWait,vanguardBoosted} from './arthur.js'
import {recoveryRate} from './kits.js'
import {skillForm,skillTitle} from './skill-form.js'
import {art,skillIcon} from './heroes.js'
import {passives,passiveIcon} from './passives.js'
import {tagMarkup} from './skill-tags.js'
import {passiveDetails,stackReadout} from './passive-details.js'
import {equippedSpell,smiteDamage} from './common.js'
import {utilityDetails} from './utility-details.js'
import {time,wealth} from './match-ui.js'

function vanguardStatus(p,t){
  const hp=Math.round(vanguardHeal(p,t)*recoveryRate(p,t))
  return hp+' HP'+(vanguardBoosted(p,t)?' (2×)':'')+' · '+vanguardWait(p,t).toFixed(1)+'s'
}

function skillList(g,desktop){
  const p=g.player,h=p.hero,spell=equippedSpell(p)
  const [name,description]=passives[h.id]
  const row=(icon,key,title,detail,text,{i=null,form=null,slot=i===3?'shadow':i}={})=>`<article>
    <div>${icon||key}</div><div>
    ${i==null?'':`<button class="rankToggle" data-slot="${i}" aria-label="${h.skills[i]?.[0]??title} ranks" ${desktop?`aria-keyshortcuts="${key}"`:''}>${desktop?`<kbd>${key}</kbd> `:''}Ranks ›</button>`}
    <b>${title}</b>${slot==null?'':tagMarkup(p,slot,form)}<small>${detail}</small><p>${text}</p>
    ${i==null&&key==='P'&&h.id===538?spearGuide(p,g.time):''}</div>
  </article>`
  const image=key=>`<img src="assets/skills/${key}.png" alt="">`
  const state=end=>readyState(end,g.time)
  function utility(slot){
    const {name,summary,description}=utilityDetails(g,slot)
    return row(image(slot),'',name,summary,description,{slot})
  }
  const keys=desktop?matchKeys(g.settings).skills:['I','II','III']
  const skills=h.skills.map((skill,i)=>{
    const form=skillForm(p,i,g.time)
    return row(skillIcon(h,i,form),keys[i],skillTitle(h,i,form),skillSummary(g,i),form?.description??skill[2],{i,form})
  })
  const passive=h.id===538?'Passive · Damage before defenses':'Passive · '+(h.id===166&&p.hp?vanguardStatus(p,g.time):passiveDetails(p,g.time))
  return [
    row(passiveIcon(h),'P',name,passive,description),
    ...skills,
    ...(h.id===153?[row(skillIcon(h,3),desktop?'T':'IV','Shadow',shadowSummary(g),shadowInfo,{i:3})]:[]),
    ...(p.roam?.skill?[row(`<img src="assets/items/${p.roam.id}.png" alt="">`, '',p.roam.skill.name,
      (desktop?'Y · ':'')+state(g.time+roamCooldown(g,p))+' · Team cooldown',p.roam.skill.text)]:[]),
    row(image('common-'+p.common),'',spell.name,commonSummary(g),spell.description,{slot:3}),
    utility('recall'),utility('recovery')
  ].join('')
}

function rankPanel(g,i){
  const p=g.player,h=p.hero
  const [title,,description]=i===3?['Shadow',null,shadowInfo]:h.skills[i]
  const current=i===3?shadowRank(p):p.ranks[i]
  const available=i!==3&&g.canUpgrade(p,i)
  return `<div class="rankTitle"><button aria-label="Back to skills">‹ Skills</button>
    ${skillIcon(h,i)}<div><b>${title}</b>
    <small>${current?'Rank '+current:'Unlearned'}${i!==3&&p.maxMana?' · '+skillCost(p,i)+' MP':''}</small></div>
    </div>
    ${rankTable(title,liveSkillRanks(g,i),current,available)}
    <small>At Lv. ${p.level} with current gear, Arcana and buffs. Damage before defenses.</small>
    <p>${description}</p>`
}

function stats(g){
  const p=g.player
  const cooldown=end=>{
    const left=secondsLeft(end,g.time)
    return left?left+'s':'Ready'
  }
  const list=[['Health',Math.ceil(p.hp)+' / '+p.max]]
  const forecast=healingForecast(p,g.time,g)
  const {general,veil}=healthSegments(p,g.time,true,forecast)
  if(general)list.push(['General shield',Math.ceil(general)])
  if(veil)list.push(['Magic-only shield',Math.ceil(veil)])
  const flight=defenseAlert(g)
  if(flight&&!flight.dodged){
    list.push(['In flight',flight.label])
    if(flight.at!=null)list.push(['First arrival',flight.name+' · ~'+impactCountdown(flight.at,g.time)])
    if(flight.impact){
      const {label,remaining,count}=flight.impact
      list.push([count>1?'First '+count+' shots':'First shot',label+' · '+Math.ceil(remaining)+' HP left'])
      for(const later of flight.followUps??[]){
        const hit=later.impact
        const source=hit.count>1?hit.count+' shots':later.name
        list.push([source+' · ~'+impactCountdown(later.at,g.time),hit.label+' · '+Math.ceil(hit.remaining)+' HP left'])
      }
    }
  }
  const dodge=flight?.dodged?flight:flight?.takeoff
  if(dodge)list.push(['Takeoff in '+impactCountdown(dodge.at,g.time),'Dodges '+dodge.dodged+(dodge.dodged===1?' shot':' shots')])
  for(const d of g.defenses)if(d.focus===p&&defenseWarning(d,p,g.time)==='locked'){
    const due=nextDefenseFire(d,g.time),name=d.kind==='base'?'Crystal targeting you':'Tower targeting you'
    if(p.halberd&&due>=takeoffTick(p,g.time)){
      list.push([name,'Lock breaks on takeoff'])
      continue
    }
    list.push([name,nextShotLabel(d)+' · '+impactCountdown(due,g.time)])
    list.push(['Before reductions',nextShotPower(d,g.time)])
  }
  if(p.hp&&soulActive(p,g.time)){
    list.push(['Souleater',Math.ceil(p.shield)+' shield · '+(p.soulUntil-g.time).toFixed(1)+'s'])
    if(p.soulNext!=null){
      const heal=Math.round(soulConversion(p).heal*recoveryRate(p,p.soulNext))
      list.push(['Next conversion','Up to '+heal+' HP in '+(p.soulNext-g.time).toFixed(1)+'s'])
    }
  }
  if(p.bomb?.until>g.time)list.push(['Time Bomb',Math.round(p.bomb.damage)+' before defenses in '+impactCountdown(p.bomb.until,g.time)])
  if(p.flux?.until>g.time&&p.flux.speed)list.push(['Time Flux speed','+'+p.flux.speed+' for '+tenthsLeft(p.flux.until,g.time)+'s'])
  if(p.traceUntil>g.time)list.push(['Traceless healing',Math.round(forecast?.trace||0)+' HP expected'])
  if(forecast?.flux)list.push(['Time Flux healing',Math.round(forecast.flux)+' HP expected'])
  for(const row of forecast?.rows??[]){
    const name={recoverUntil:'Recovery',dewUntil:'Healing Dew',sharedDewUntil:'Shared Dew',
      soulUntil:'Souleater',hymn:"Can't Touch This",song:'Hymn on you',tune:'Tune on you',starburst:'Starburst',
      campHeal:'Jungle healing'}[row.key]
    list.push([name+' ×'+row.left,pulseEstimate(row)+(row.key==='soulUntil'?' if untouched':' expected')])
  }
  const tether=linkPartner(g,p)
  if(tether){
    const {partner,link,distance}=tether
    list.push(['Starburst partner',partner.hero.name],['Link distance',distance.toFixed(1)+' / '+linkRange])
    const risk=!g.replay&&linkRisk(link,forecast)
    if(risk)list.push(['Link forecast',risk])
    if(p.starPulse?.at>linkStart(link))list.push(['Last pulse',pulseEstimate(p.starPulse)])
  }
  if(p.roam?.skill?.name==='Starburst'){
    list.push(['Starburst charges',(p.stars??2)+' / 2'])
    if(p.nextStar>g.time)list.push(['Next charge',secondsLeft(p.nextStar,g.time)+'s'])
  }
  list.push(['HP per 5s',healthRegen(p)])
  const natural=nextRegeneration(g)
  if(natural)list.push(['Next HP regen',Math.round(natural.hp)+' HP · '+tenthsLeft(natural.at,g.time)+'s'])
  if(p.maxMana)list.push(['Mana',Math.floor(p.mana)+' / '+p.maxMana],['MP per 5s',+manaRegen(p).toFixed(2)])
  const display=n=>Number(n.toFixed(1))
  list.push(['Physical attack',display(basePower(p,g.time))],['Magic attack',display(p.magic||0)])
  const spear=p.hero.id===538&&spearCount(p,g.time)
  const rate=attackRate(p,g.time),interval=spear?spearForms[spear].duration/rate:liveAttackInterval(p,g.time,rate),penalty=attackPenalty(p,g.time)
  list.push(['Move speed',Math.round(g.walkSpeed(p)*movementScale)],['Attack range',rangePoints(g.attackReach())],
    ['Attack speed bonus',display(100*(rate-1))+'%'],
    [spear?'Spear Will interval':p.hero.id===537?'Ranged interval':'Attack interval',interval.toFixed(2)+'s'])
  list.push(['Cooldown reduction',protectionPercent(1-cooldownFactor(p,g.time))])
  if(p.hero.id===537)list.push(['Melee interval',punchInterval(interval,p,g.time).toFixed(2)+'s'])
  if(penalty>0)list.push(['Attack speed reduction',display(100*penalty)+'%'])
  for(const [key,title,end] of [['shot','Chastising Shot',p.chastiseUntil],['rage','Mounting Rage',p.rageEnd],
    ['captivated','Captivate',p.captivated]]){
    const summary=stackReadout(p,g.time,key)
    if(summary)list.push([title,summary+' · '+Math.ceil(end-g.time)+'s'])
  }
  if(p.hero.id===166&&p.hp)list.push(['Holy Vanguard',vanguardStatus(p,g.time)])
  for(const magic of [false,true]){
    const type=magic?'Magic':'Physical'
    const flat=flatPierce(p,g.time,magic),percent=percentPierce(p,g.time,magic)
    list.push([type+' defense',display(defense(p,g.time,magic))])
    if(flat)list.push([type+' pierce',display(flat)])
    if(percent)list.push([type+' penetration',display(percent)+'%'])
  }
  if(p.hp&&invading(p,g.time))list.push(['Enemy jungle','−'+protectionPercent(junglePenalty)+' physical and magic damage dealt'])
  const penaltyRate=towerPenalty(g,p)
  if(penaltyRate)list.push(['Enemy tower protection','−'+protectionPercent(penaltyRate)+' damage dealt'])
  const ring=arenaDefense(p,g.time)
  const phase=leapPhase(p,g.time)
  if(phase)list.push(['Leap',phase.state+' · '+phase.label+' in '+phase.timer])
  if(ring)list.push(['Tremble, Mortals','+'+ring+' defenses'])
  if(p.hero.id===123&&p.enchant>g.time)list.push(['Enchanted halberd','True damage · '+Math.ceil(p.enchant-g.time)+'s'])
  if(p.hero.id===184)list.push(...songStats(p,g.time))
  if(p.wardEnd>g.time&&!(p.tuneEnd>g.time&&p.recipient===p))list.push(['Tune of Tranquility','+'+display(p.ward)+' defenses'])
  if(p.hero.id===152&&p.hp){
    const {amount,wait}=shieldStatus(p,g.time)
    list.push(['Frozen Heart',amount+' shield'+(wait?' · '+wait+'s to refresh':'')])
  }
  if(p.hero.id===537)list.push(['Thunder Resolve',(p.resolve||0)+' / 6'],
    ['Enhanced bonus',Math.round(enhancedDamage(p))+' magic'],
    ['Wave splash',Math.round(wavePhysical(basePower(p,g.time)))+' physical + '+Math.round(waveDamage(p))+' magic'],['Enhanced recovery',Math.round(enhancedHeal(p))+' HP'])
  if(p.hero.id===129){
    if(!(p.rageEnd>g.time))list.push(['Mounting Rage','0/6 · +0 physical attack'])
    if(p.outburst>g.time)list.push(['Outburst','+'+200*p.intensity+'% attack speed'],
      ['Outburst healing',outburstDetails(p,g.time,p.intensity).join(' · ')])
  }
  if(p.hero.id===193){
    if(p.empowered>g.time)list.push(['Forward dash',rangePoints(freeDistance)])
    if(p.armorUntil>g.time)list.push(['Armor attack','+'+armorAttack(p,g.time)],['Damage blocked per hit',armorBlock(p)])
    if(p.brand>g.time)list.push(['Attack and movement speed','+'+Math.round(p.brandRate*100)+'%'])
    if(bladeRested(p,g.time))list.push(['Blade Tempest movement speed','+'+bladeSpeed(p)],
      ['Blade Tempest','+1% HP and MP per second'])
  }
  if(p.hero.id===174){
    const tier=yuTier(p,g.time)
    list.push(['Oak Bolt charge',+(oakRelease/oakRate(p,g.time)).toFixed(2)+'s'],['Vaulting Shot bolts',tier+1])
  }
  if(p.hero.id===118)list.push(['Time Flux cooldown reduction',+(100*timeReduction(p)).toFixed(1)+'%'])
  const boost=fountainSpeed(p,g.time)
  if(boost)list.push([onSpeedPlatform(p)?'Fountain movement speed':'Home Guard movement speed','+'+Math.ceil(boost*100-1e-8)+'%'])
  const sprint=sprintSpeed(p,g.time),reign=reignSpeed(p,g.time)
  if(p.rescue>0&&p.rescueUntil>g.time)list.push(['Rescue shield',Math.ceil(p.rescue)+' / '+Math.ceil(p.rescueCapacity??p.rescue)])
  if(p.rallyUntil>g.time)list.push(['Rally movement speed','+'+Math.round(rallySpeed(p,g.time)*100)+'%'])
  if(sprint)list.push(['Sprint movement speed','+'+Math.round(sprint*100)+'%'])
  if(reign)list.push(['Dark Tyrant movement speed','+'+Math.round(reign*100)+'%'])
  if(windSpeed(p,g.time))list.push(['Divine Wind movement speed','+'+Math.round(windSpeed(p,g.time))])
  if(wingSpeed(p,g.time))list.push(['Golden Winged Blessing movement speed','+'+Math.round(wingSpeed(p,g.time))])
  if(timeSpeed(p,g.time))list.push(['Time skills movement speed','+'+Math.round(timeSpeed(p,g.time))])
  if(p.common==='smite')list.push(['Smite damage',smiteDamage(p)])
  if(p.auraDefense)list.push(['Guardian defenses','+'+Math.round(p.auraDefense)],
    ['Guardian HP per 5s','+'+Number((100*p.auraRegen).toFixed(2))+'% max HP'])
  if(p.auraSpeed)list.push(['Agility attack speed','+'+p.auraSpeed+'%'],['Agility cooldown reduction',p.auraSpeed*.75+'%'],
    ['Agility mana per 5s','+'+p.auraMana])
  const catchUp=catchUpPercent(g,p)
  if(p.roam){
    const amount=p.roam.income,recipient=roamRecipient(g,p)
    const seconds=Math.max(0,Math.ceil(g.roaming[p.team].incomeAt-g.time-1e-8))
    list.push(['Roaming farm share',+(100*roamShare(g.time)).toFixed(2)+'%'],
      ['Guerrilla in '+seconds+'s',p.level===maxLevel?'Max level':'+'+withCatchUp(amount,catchUp)+' XP'],
      ['Gold if paid now',(recipient===p?'You':recipient.hero.name)+' +'+amount])
    if(p.roam.aura)list.push(['Team roaming gold',teamPickups(p)+' / '+pickupLimit(p)])
  }
  if(p.jungle?.limit)list.push(['Jungle rewards',p.hunts+' / '+p.jungle.limit])
  if(p.defenseItems?.has(1328)||p.defenseItems?.has(1350))list.push(['Blood Fury',cooldown(p.bloodReady)])
  if(p.iceArmor){
    list.push(['Ice Armor',cooldown(p.iceReady)])
    list.push(['Impact',cooldown(p.impactReady)])
  }
  if(p.weapons?.has(11311)||p.weapons?.has(1157)){
    list.push(['Dispel',cooldown(p.skyReady)])
    list.push(['Maim',cooldown(p.maimReady)])
  }
  if(p.weapons?.has(1141)||p.weapons?.has(1156))list.push(['Daybreak',cooldown(p.bowReady)])
  if(p.magicItems?.has(1239)||p.magicItems?.has(1242))list.push(['Moonguard',cooldown(p.moonReady)])
  if(p.magicItems?.has(1233))list.push(['Echo',cooldown(p.echoReady)])
  for(const [id,name,key] of [[1327,'Countersiege','counterReady'],[1161,'Traceless','traceReady'],[1353,'Firstlight','lightReady'],[1534,'Devastating Blow','blowReady'],[1534,'Divine Power','divinePowerReady']]){
    if(p.weapons?.has(id)||p.defenseItems?.has(id))list.push([name,cooldown(p[key])])
  }
  if(p.weapons?.has(1159))list.push(['Tempest',(p.tempestUntil>g.time?p.tempestCount:0)+' / 5'])
  if(p.magicItems?.has(1234)||p.weapons?.has(1128))list.push(['Frostbite',cooldown(p.frostbiteReady)])
  if(p.magicItems?.has(1727))list.push(['Purge',(p.purgeUntil>g.time?p.purgeStacks:0)+' / 6'])
  if(p.enlightenment)list.push(['Enlightenment',(100*p.enlightenment).toFixed(1)+'%'])
  if(p.weapons?.has(1127))list.push(['Dark Curtain',cooldown(p.curtainReady)])
  if(p.magicItems?.has(1227))list.push(['Mana Shield',cooldown(p.manaShieldReady)])
  if(p.magicItems?.has(1728))list.push(['Excalibur',p.excaliburUntil>g.time?'+'+p.excaliburStacks*10+'% attack speed':'Ready'])
  if(p.weapons?.has(1134)||p.magicItems?.has(1236)||p.defenseItems?.has(13310))list.push(['Savagery',p.master?.until>g.time?'Charged':cooldown(p.masterReady)])
  if(p.weapons?.has(1135))list.push(['Spark',(p.sparks||0)+' / 3'])
  if(p.weapons?.has(11210))list.push(['Mortal Punisher',cooldown(p.punisherReady)])
  for(const [label,rate] of [['Physical lifesteal',attackDrain(p,g.time)],['Physical skill lifesteal',skillDrain(p)],['Magic lifesteal',magicDrain(p,g.time)]]){
    if(rate)list.push([label,display(rate*100)+'%'])
  }
  if(criticalRate(p))list.push(['Critical rate',display(criticalRate(p))+'%'],['Critical damage',display(criticalDamage(p))+'%'])
  if(p.defenseItems?.has(1337))list.push(["Sage's Sanctuary",sanctuaryStatus(p,g.time)])
  if(p.defenseItems?.has(1335))list.push(['Mist Veil',Math.ceil(p.veil||0)+' magic shield · '+secondsLeft(p.veilReady,g.time)+'s to refresh'])
  if(p.defenseItems?.has(1338))list.push(['Fearless','+'+(p.fearlessUntil>g.time?p.fearless:0)+'% damage and movement'])
  if(p.capeAt!=null)list.push(['Conflagration',impactCountdown(p.capeAt,g.time)])
  if(p.defenseItems?.has(1336))list.push(['Frost Shock',cooldown(p.shockReady)])
  if(p.defenseItems?.has(1347))list.push(['Longnight Guardian',cooldown(p.guardReady)])
  if(p.breeze>g.time)list.push(['Encouraging Thoughts','+'+qiaoActions.haste.rate/100+'% speed · '+tenthsLeft(p.breeze,g.time)+'s'])
  if(p.hero.id===114){
    list.push(['Mech repair',repairAmount(p)+' HP per hit'])
    if(p.overcharge>g.time)list.push(['Overcharge','+'+Math.round(100*mechSpeed(p,g.time))+'% speed · '+Math.ceil(p.shield)+' shield'])
    if(p.slam>g.time)list.push(['Slam ready',impactCountdown(p.slam,g.time)+' left'])
    if(p.mechSpin)list.push(['Spin pulses',p.mechSpin.count+' / '+spinTicks])
  }
  if(p.hero.id===117){
    const refill=p.hp&&p.earth>g.time?' · Refill in '+impactCountdown(p.earth,g.time):''
    list.push(['Earth shield',earthLeft(p)+' / '+Math.ceil(earthShield(p))+refill])
    if(p.hurricane)list.push(['Hurricane Hammer','+'+Math.round(spinSpeed(p)*100)+'% speed · '+spinCount(p)+' / '+spinStacks+' stacks'],
      ['Spin shield',Math.ceil(p.spinBarrier||0)+' · Ends in '+impactCountdown(p.hurricane.end,g.time)])
  }
  if(p.hero.id===105)list.push(['Battle Spirit',Math.floor(p.spirit)+'%'])
  if(catchUp)list.push(['Catch-up XP','+'+catchUp+'%'])
  list.push(['XP',p.level===maxLevel?'Max level':Math.floor(p.xp)+' / '+xpNeeded(p.level)])
  if(!g.practice){
    const {at,xp,gold}=nextIncome(g.time)
    const gain=Math.round(withCatchUp(xp,catchUp)*10)/10
    list.push(['Income in '+secondsLeft(at,g.time)+'s','+'+gold+'g'+(p.level===maxLevel?'':' · +'+gain+' XP')])
  }
  list.push([g.firstBlood?'Your bounty':'First Blood value',killGold(g,p)],['Gold available',Math.floor(p.gold)],['Total value',wealth(p)],
    ['Kills / Deaths / Assists',[p.kills,p.deaths,p.assists].join(' / ')],
    ['Allies healed',Math.floor(p.healing)],['Hero damage',Math.floor(p.damage)],['Damage taken',Math.floor(p.taken)],
    ['Structure damage',Math.floor(p.structureDamage)])
  if(p.arcana){
    p.arcana.forEach((n,i)=>{if(n)list.push([arcana[i][0],n+' × Lv. 5'])})
    for(const [key,v] of summary(p.arcanaStats))list.push(['Arcana · '+key,v])
  }
  return list.map(([label,value])=>`<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')
}

function guide(g,desktop){
  const keys=matchKeys(g.settings)
  const custom=[0,1,2,3].some(i=>castOverride(g.settings,g.player.hero.id,i)!=='inherit')
  const mode=i=>({press:'key press',click:'left click',release:'key release'})[castMode(g.settings,g.player.hero.id,i)]
  const lines=desktop?[
    [keys.move,'Move'],['Right-click','Walk on the field or minimap. Click an enemy or its health bar to pursue and attack.'],['Right-drag','Steer from open ground toward the cursor. Release to stop.'],['Ctrl','Hold over the field to preview attack range and the first target.'],['Ctrl + right-click','Attack enemies in range, then continue walking. Works on either map too.'],['Shift + right-click','Queue a walk. Hold Ctrl too for attack-move.'],['Backspace','Remove the last queued stop and keep walking'],['X','Stop and release target'],
    ['End','Follow the opening guide. You can also right-click the lane badge on either map.'],
    ['Mouse wheel','Zoom in on the battlefield or scroll back to the full view'],
    ['Shift-click','Lock an enemy or its health bar for basic attacks. Shift-click again to release.'],
    ['Shift + Space','Attack enemy heroes only. Release Space to end the hold.'],
    ['Left click / Space','Attack in range'],[keys.skills.split('').join(' / '),custom?[0,1,2].map(i=>keys.skills[i]+' on '+mode(i)).join(' · ') + '. Hold Shift first to preview.':g.settings.clickCast?'Select then click the field or an enemy portrait. Hold Shift first to cast on release. Charged skills always use release.':g.settings.quickCast?'Cast on press. Hold Shift first to aim and release to cast.':'Hold to aim and release to cast'],['Right-click / Esc','Cancel aim'],
    ['1 / 2 / 3','Upgrade skills'],[keys.common,g.player.common==='teleport'?'Select a destination on the map. Press again or Esc to cancel.':custom?'Common skill on '+mode(3):g.settings.clickCast?'Select common skill and click the field to cast.':g.settings.quickCast?'Cast common skill on press. Shift + '+keys.common+' to preview.':'Common skill'],[keys.recall+' / '+keys.recovery,'Recall / Recovery'],
    ['B / V','Shop / Quick buy'],['Tab','Tap for the report. Hold for live scores and add Shift to compare builds.'],['F2 / Hero portrait','Open Stats. Press F2 again to resume.'],['P','Clash Lane portal when available']
  ]:[['Move',g.settings.stickMode==='follow'?'Start near the joystick and drag to steer. The joystick follows your thumb.':
    g.settings.stickMode==='visual'?'Drag near the joystick to steer from your first touch. The wheel stays in place.':'Drag the left joystick'],['Attack',g.settings.preciseAttack!=='off'&&g.settings.precisionCast==='lift'?'Release Attack to strike':'Hold the large attack button'],['Skills',g.settings.cancelDelay?'Hold '+(g.settings.edgeCancel?'outside the ring':'over Cancel')+' for '+g.settings.cancelDelay+' ms. Release on red to cancel.':g.settings.edgeCancel?'Drag to aim. Release outside the red ring to cancel.':'Drag to aim. Release to cast or move onto Cancel.'],['Touch skill aim','Quick needs a shorter drag. Precise gives more room to place a skill.'],['Upgrade','Tap + beside an available skill'],['Map','Hold and drag to look around']]
  if(!g.player.hero.ranged)lines.push(['Melee attack','Line up enemies in front of you to hit several with one swing. Clipping a defender under their tower can draw its fire.'])
  if(desktop)lines.push(['Shift + B','View the recipe for the first offer or the next item you can afford.'])
  if(g.settings.showNextItem)lines.push(['Next item','The ring shows how much of the price you have saved. Tap Need or Full to view the recipe without spending gold.'])
  lines.push(['Respawn route','Choose Route during the countdown to plan your return. The arrival time includes the wait. Reopen Route and choose Stop to cancel.'])
  if(!g.practice)lines.push(['Objective walk','Choose Walk in Scoreboard → Objectives to travel without calling allies. After a team call, '+(desktop?'press End':'tap the teal Walk button')+' to follow the dotted path. The walk ends if the monster leaves or your team learns it was taken.'])
  if(!g.practice)lines.push(['Objective attack','At the final stop, '+(desktop?'press End when Hit appears':'tap Lock & hit')+' to lock the monster and attack once. '+(desktop?'Press End again':'Tap Unlock')+' to release it. A Smite tap favors this target in range.'])
  if(g.player.common==='smite')lines.push(['Smite timing',(g.settings.lastHitHints?'Watch for Smite now or a countdown near the monster. ':'')+'If your target is lost, release to save Smite or aim again to choose another target.'])
  lines.push(['Queued skill','A ready skill can wait up to 0.5s. The gold timer shows the estimated wait for movement or control effects to end. '+
    (desktop?'Right-click or press Esc to cancel.':'Tap Cancel to drop the queued skill without attacking or changing direction.')])
  lines.push(desktop?['F3','Inspect active effects. Use ← → to browse and Esc to close. You can also hover over an effect.']:
    ['Active effects','Hold an icon and slide to inspect. Hold › for the next page. Lift to close.'])
  if(desktop)lines.push(['F4','Inspect skills with ← →. Esc closes the panel. Hover over Attack to see your passive.'])
  if(!desktop&&g.settings.holdSkillInfo)lines.push(['Skill details','Hold + for 1 second to compare ranks. In On release mode, hold a skill still to read it. Lift to close. Charged skills and recasts stay active.'])
  if(g.practice)lines.push([desktop?'7':'Practice','Adjust levels, speed, gold, cooldowns, waves and enemy AI.'],
    [desktop?'8':'Enemy cast','Choose an enemy skill to dodge or block. Tap the countdown to reopen Practice.'])
  else lines.push([desktop?'Hold 7 / 8 / 9 / 0':'Hold an ally portrait','Follow a teammate. Blue shows health. Green means their ultimate is ready. Lightning means low mana.'])
  if(!g.practice)lines.push([desktop?'Backquote / ← →':'Auto view','While respawning, follow fights automatically. Select a teammate to stay with them.'])
  if(desktop)lines.push(['M','Open team signals'],['J / U / I / O','Attack / Retreat / Assemble / Caution at the cursor on the field or minimap'],['K','Death recap while respawning'])
  else lines.push(['Team signals','Tap + for the full map. Hold + and slide to a command to signal at your hero, or slide onto the minimap to mark a location.'])
  lines.push([desktop?'Shift + I':'Tap Defend','Call teammates to the threatened tower or crystal. The reply shows who can help and when to expect them.'])
  if(!g.practice)lines.push(['Clear wave','Mark a visible enemy minion. Check Objectives for teammates on the way and their estimated time to attack range.'])
  if(!g.practice&&g.player.hero.lane.endsWith(' Lane'))lines.push([desktop?'Wait for me · Shift + I':'Wait for me','Pan to your lane when an ally is near the wave. Ask them to wait until you can share the rewards.'])
  if(!g.practice)lines.push(desktop?['Shift + Y / N / P','When an ally proposes surrender, vote yes, vote no or encourage the team.']:
    ['Surrender vote','Tap the fist to encourage your team. Tap the arrow to decline votes for the rest of this match.'])
  if(!desktop){
    const gesture=g.settings.scoreGesture
    const action=gesture==='hold'?'Hold':gesture==='double'?'Double-tap':'Tap'
    lines.push(['Scoreboard/Settings',action+' the score for the report or the gear to pause.'+
      (gesture==='single'?' Hold the score for live scores and slide down to compare builds.':'')])
  }
  lines.push([desktop?'Tab then S':'Scoreboard → Signals','Share status or equipment. Mark an enemy spell as used to estimate its cooldown. Select again to clear.'])
  if(!g.practice)lines.push([desktop?'B then K':'Equipment → Key','Inspect gear suggestions against the opposing team. Preorder an item to prioritize it in Quick Buy.'])
  if(!g.practice)lines.push(desktop?['Enter then skill, B or Tab','Share skill status, gold needed for your next item or the team gold difference. In Equipment, Y shares the selected item. Esc cancels.']:
    ['Chat bubble','Drag to a skill for its status, the gold bag for your next item, the score for team gold, or a target on the field or minimap to call for help.'])
  lines.push([desktop?'N':'Active item','Use your equipped item. In the shop, select an owned item and choose Equip to switch abilities.'])
  if(g.player.hero.id===538&&desktop)lines.push([keys.skills[1],'Hold to charge, then release to dash.'])
  if(g.settings.shotWarnings&&g.player.hero.id===167)lines.push(['Protective Shroud','When Block lights up, cast before the countdown ends to stop the incoming skill and gain a shield.'])
  if(g.settings.shotWarnings&&g.player.hero.id===174)lines.push(['Protecting Winds','Guard marks physical damage you can prevent. Resist means the first 0.25s of Winds can stop incoming control. Magic damage still lands.'])
  if(g.player.common==='cleanse')lines.push(['Purify',(g.settings.shotWarnings?'Resist counts down to incoming control. Cast before impact to prevent it. ':'')+'Clear shows how long you would stay controlled. A red ! warns that casting will detonate an attached bomb.'])
  if(g.settings.shotWarnings&&g.player.common==='intimidate')lines.push(['Intimidate','When no nearby hero can be weakened, Guard counts down to a hit you could survive by casting now.'])
  if(g.player.hero.id===153&&desktop)lines.push(['T','Shadow'])
  lines.push(['Skills → Ranks','Compare ranks with your current gear and buffs.'+(desktop?' Press a skill key on the Skills tab to inspect it. Backspace returns to the list.':'')])
  if(!desktop&&g.settings.preciseAttack!=='off'){
    const gesture=g.settings.preciseAttack==='fan'?'Aim along the center of the fan.':'Drag the crosshair onto an enemy.'
    const first=g.settings.precisionCast==='tap'?' The first strike uses your default target.':''
    const timing=g.settings.attackTiming?' Lift when you see “Release to queue” to reserve the next attack.':''
    lines.push(['Precise basic attack',gesture+' Release on gold to lock or red to clear. Return to center for smart targeting.'+first+timing])
  }
  if(g.settings.shotWarnings)lines.push(['Incoming shots','Sidestep the red path of a visible Burning Sun Arrow or Shark Cannon. Leave the red circle if a teammate will trigger the blast. The fireball count shows how many would hit you. Follow the chevrons to dodge them or escape a vortex, beam, spin or field. Amber chevrons mean you can leave the center to take less damage.'])
  if(g.settings.shotWarnings&&g.player.common==='flash')lines.push(['Flash landing','Aim Flash to check the landing. Red warns of danger and amber marks a partial escape. Teal shows which attack you would dodge.'])
  if(g.settings.shotWarnings)lines.push(['Tower risk','An orange ! marks an attack that could draw tower or crystal fire. Even a last hit can catch a defender. Idle attacks and attack-move skip these shots.'])
  if(g.settings.shotWarnings)lines.push(['Incoming fire','The red section of your HP bar shows how much health the first tower, crystal or fountain shot could remove. Shots arriving together share the same estimate. Leaving range stops new shots. Bolts already fired still follow you.'])
  if(g.settings.edgeAlerts)lines.push(['Offscreen enemies','Arrows point to nearby enemies in team vision. The red ring shows health. A gold padlock marks your target.'])
  if(desktop||indicatorSlot(g.player.hero.id)!=null&&g.settings.skillIndicator==='precise')
    lines.push(['Approach','The dashed line ends where you expect to enter range. The timer estimates the walk if the target stays put.'+
      (g.settings.shotWarnings?' Orange warns that the route enters or crosses enemy firing range.':'')])
  if(g.settings.portraits)lines.push([desktop?'L / Portraits':'Target Lock Display','Tap to lock and attack in range. Tap again to unlock. Drag a skill to a portrait for one cast. If the target disappears, release there to cancel.'+
    (g.settings.shotWarnings?' A red ! marks attacks that could draw tower or crystal fire.':'')+
    (desktop?' L cycles targets without attacking.':'')])
  if(!desktop&&g.settings.tapHealthBars)lines.push(['Enemy health bars','Tap a hero, boss, golem, Falcon or Sprite bar to lock and attack once in range. Tap again to unlock. Hold overlapping bars and slide to choose.'])
  const panning=g.settings.cameraMovement!=='off'
  if(desktop)lines.push(['Backquote / Home',`Toggle free camera with backquote. Pan with arrows${panning?' or the screen edges':''}. Home follows your hero.`])
  if(panning){
    if(!desktop&&g.settings.cameraMovement==='wheel')lines.push(['Camera wheel','Drag the upper right of the field to pan. In portrait, start below the teammate row. Release to follow your hero.'])
    else lines.push([desktop?'Middle drag / Alt + drag':'Swipe the field','Drag the terrain to look around. Release to resume your camera mode.'])
  }
  if(!desktop&&g.settings.cameraShift)lines.push(['Camera shift','Drag the camera icon to shift the view. Tap it to center on your hero.'])
  if(g.settings.followSkills)lines.push(['Follow skill aim','Aiming a line or area skill shifts the view toward the edge of its range.'])
  if(g.settings.attackTiming)lines.push(['Attack timing','Orange shows windup. Move on blue. Tap when the end lights up. A gold check confirms your swing. Tap a sword portrait to lock and attack. An orange ! warns you may lose range.'])
  const priority=attackControls.priority.labels[g.settings.target]
  if(priority)lines.push([priority,g.settings.target==='near'?
    'Attack the closest eligible enemy, including minions and exposed structures. Lock an enemy to override this choice.':
    'Favor enemy heroes. If two have the same '+(g.settings.target==='weak'?'percentage of HP':'amount of HP')+', attack the closer one.'])
  if(g.settings.autoAttack)lines.push(['Auto basic attack','Attack in range when idle. Tap Attack to stay on one enemy. Follow-ups pause during immunity, movement, aiming, recall or hiding in brush.'+(desktop?' Press X to stop until you attack again.':'')])
  if(g.settings.chase&&g.settings.chase!=='off')lines.push(['Chase distance',
    'Hold Attack to approach. The dashed line shows where you’ll stop and how long the walk takes. '+
    (g.settings.chaseWhenMove?'Release to follow your movement direction.':'Release or steer to stop chasing.')])
  if(g.settings.advanced)lines.push([desktop?keys.minion+' / '+keys.tower:'Helmet / Tower','Target minions and monsters or exposed structures. '+(g.settings.lastHitHints?
    'Tap the lit helmet for the gold shown. If you see “Stand still to finish”, release movement first.':'A last hit adds half the minion’s base gold before sharing.')])
  if(!desktop&&g.settings.advanced&&g.settings.slideAttack&&g.settings.preciseAttack==='off')
    lines.push(['Slide to switch','Hold any attack button and slide onto another to switch targets. Slide back to Attack to use your lock.'])
  lines.push(['Objective','Stay behind your minions. Break the towers in one lane and destroy the enemy crystal.'])
  return lines.map(([key,text])=>`<div><b>${key}</b><span>${text}</span></div>`).join('')
}

export function pauseMenu(dialog,g,desktop,{page='Skills',resume,again,leave,changed}){
  const p=g.player,wait=waitToVote(g)
  const labels=['Skills','Stats','Settings','Controls']
  dialog.innerHTML=`<section class="pauseMenu">
    <header><img src="${art(p.hero)}" alt=""><div><b>${p.hero.name}</b><small>Lv. ${p.level} · ${p.hero.lane}</small></div><strong>Paused · ${time(g.time)}</strong></header>
    <nav>${labels.map(label=>`<button>${label}</button>`).join('')}</nav>
    <section class="abilityList">
      <div class="skillRows">${skillList(g,desktop)}</div>
      <div class="liveRanks" hidden></div>
    </section>
    <dl hidden>${stats(g)}</dl>
    <section class="settings liveSettings" hidden>
      ${matchFields(`
      <small>Changes apply immediately.</small>
      <div class="concede">
        <div><b>Surrender</b><small id="voteHelp">${wait?'Available in '+time(wait):g.vote?'Vote in progress':'Four votes end the match in defeat.'}</small></div>
        <button id="startVote" aria-describedby="voteHelp" ${wait||g.vote?'disabled':''}>Start vote</button>
        <button id="cancelVote" hidden>Cancel</button>
      </div>
      `,p.hero)}
    </section>
    <section class="keyList" hidden>${guide(g,desktop)}</section>
    <footer><button id="leave">Hero selection</button><button id="replay">Play again</button><button id="resume" class="gold" autofocus>Resume</button></footer>
  </section>`
  const panel=dialog.querySelector('.liveSettings')
  const start=panel.querySelector('#startVote'),cancel=panel.querySelector('#cancelVote')
  start.onclick=()=>{
    if(cancel.hidden){
      start.textContent='Confirm'
      cancel.hidden=false
    }else if(propose(g))resume()
  }
  cancel.onclick=()=>{
    start.textContent='Start vote'
    cancel.hidden=true
  }
  if(g.practice){
    panel.querySelector('.concede').remove()
    dialog.querySelector('#leave').textContent='Heroes'
    dialog.querySelector('#replay').textContent='Restart'
  }
  const list=dialog.querySelector('.abilityList')
  const rows=list.querySelector('.skillRows'),ranks=list.querySelector('.liveRanks')
  let listScroll=0,slot
  function showRanks(button){
    if(ranks.hidden)listScroll=list.scrollTop
    slot=button.dataset.slot
    ranks.innerHTML=rankPanel(g,Number(slot))
    rows.hidden=true
    ranks.hidden=false
    list.scrollTop=0
    const current=ranks.querySelector('[aria-current]')
    if(current)list.scrollTop=Math.max(0,Math.ceil(current.getBoundingClientRect().bottom-list.getBoundingClientRect().bottom))
    ranks.querySelector('button').focus({preventScroll:true})
  }
  function backToSkills(){
    rows.hidden=false
    ranks.hidden=true
    list.scrollTop=listScroll
    const button=rows.querySelector(`[data-slot="${slot}"]`)
    button.focus({preventScroll:true})
    button.scrollIntoView({block:'nearest'})
  }
  list.onclick=e=>{
    const button=e.target.closest('button')
    if(!button)return
    if(rows.contains(button))showRanks(button)
    else backToSkills()
  }
  function updatePreference(name){
    changed(name)
    if(name==='panSpeed'||name==='precisionBuffer'||name==='skillBuffer'||name==='visionStrength')return
    if(name==='keyboard')rows.innerHTML=skillList(g,desktop)
    dialog.querySelector('.keyList').innerHTML=guide(g,desktop)
  }
  for(const field of fillPreferences(panel,g.settings)){
    // WebKit can defer change on a tapped range until focus leaves it.
    // Save each wheel stop as soon as its visible label changes.
    field.addEventListener(field.closest('.modeOptions,.bufferRow,.visionStrength,.cameraSpeed')?'input':'change',()=>{
      readPreference(field,g.settings)
      updatePreference(field.name)
    })
  }
  keyEditor(panel,g.settings,updatePreference)
  layoutSettings(panel,g.settings,p.hero,changed,p.common)
  wheelSettings(panel,g.settings,p.hero,name=>{
    changed(name)
    if(name==='castByHero'||name==='cancelDelay')dialog.querySelector('.keyList').innerHTML=guide(g,desktop)
  })
  const tabs=dialog.querySelectorAll('.pauseMenu > nav button')
  const pages=dialog.querySelectorAll('.pauseMenu > :is(section,dl)')
  let selected=0
  function select(i){
    selected=i
    tabs.forEach((t,j)=>t.setAttribute('aria-pressed',i===j))
    pages.forEach((page,j)=>page.hidden=i!==j)
  }
  tabs.forEach((b,i)=>b.onclick=()=>{
    // WebKit can leave focus in a hidden select after a key change.
    // Keep the next shortcut inside the pause menu on desktop.
    if(desktop)b.focus({preventScroll:true})
    select(i)
  })
  select(Math.max(0,labels.indexOf(page)))
  dialog.querySelector('.pauseMenu').onkeydown=e=>{
    // Leave sliders, drop-downs and the layout editor in charge of their keys.
    if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return
    if(selected===0&&desktop){
      const button=[...rows.querySelectorAll('.rankToggle')].find(b=>b.getAttribute('aria-keyshortcuts')===e.key.toUpperCase())
      if(button||e.key==='Backspace'&&!ranks.hidden){
        e.preventDefault()
        if(!e.repeat)button?showRanks(button):backToSkills()
        return
      }
    }
    if(e.target.id!=='resume'&&![...tabs].includes(e.target)&&!list.contains(e.target))return
    const pane=pages[selected]
    const step=Math.max(40,pane.clientHeight-40)
    const scroll={ArrowDown:40,ArrowUp:-40,PageDown:step,PageUp:-step,Home:-pane.scrollHeight,End:pane.scrollHeight}
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      select((selected+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length)
      tabs[selected].focus()
    }else if(Object.hasOwn(scroll,e.key))pane.scrollTop+=scroll[e.key]
    else return
    e.preventDefault()
  }
  dialog.querySelector('#resume').onclick=resume
  dialog.querySelector('#leave').onclick=leave
  dialog.querySelector('#replay').onclick=again
  if(!dialog.open)dialog.showModal()
}
