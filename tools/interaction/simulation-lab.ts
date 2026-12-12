import {getHero} from '../../src/heroes';
import type {PickId} from '../../src/river-roster';
import {EQUIPMENT,getEquipment} from '../../src/items';
import {laneActions,SimulationSession,SIMULATION_FRAME_LIMIT,type SimulationConfig} from './simulation-session';
import {SimulationTimeline,replaySimulation,type SimulationRunOptions} from './simulation-runner';
import {formatReplayDifference,type ReplayDifference} from './simulation-comparison';
import {NATIVE_MINION_ATTACK_SLOTS} from '../../src/native-minion-attack-profile';
import {NATIVE_WAVE_UNITS} from '../../src/native-wave-profile';
import {sourceToSimulation} from '../../src/native-layout';
import {riverRadius,watchLabel} from '../../src/river-watch';
import {MINION_COMMANDS} from './minion-basic-scenario';
import {JUNGLE_COMMANDS,JUNGLE_LAB_OPTIONS,configuredJungleLabKey} from './jungle-attack-scenario';
import {BROWSER_ARCANE_BOOTS_PROFILE} from '../../src/browser-arcane-boots-profile';
import {DUEL_COMMANDS,duelUsesMagic,type DuelTargetKind} from './hero-duel-scenario';
const hero = document.querySelector<HTMLSelectElement>('#hero')!;
const seed = document.querySelector<HTMLInputElement>('#seed')!;
const summary = document.querySelector<HTMLElement>('#summary')!;
const report = document.querySelector<HTMLOutputElement>('#report')!;
const map = document.querySelector<HTMLCanvasElement>('#map')!;
const ctx = map.getContext('2d')!;
const scenario = document.querySelector<HTMLSelectElement>('#scenario')!;
const rank = document.querySelector<HTMLSelectElement>('#rank')!;
const spinTarget=document.querySelector<HTMLSelectElement>('#spin-target')!;
const minionKey=document.querySelector<HTMLSelectElement>('#minion-key')!;
const jungleKey=document.querySelector<HTMLSelectElement>('#jungle-key')!;
const duelTarget=document.querySelector<HTMLSelectElement>('#duel-target')!;
const equipmentOwner=document.querySelector<HTMLSelectElement>('#duel-equipment-owner')!;
const equipmentItem=document.querySelector<HTMLSelectElement>('#duel-equipment-item')!;
for(const category of [...new Set(EQUIPMENT.map(item=>item.category))]){
  const group=document.createElement('optgroup');group.label=category;
  for(const item of EQUIPMENT.filter(item=>item.category===category)){
    const option=document.createElement('option');option.value=item.id;option.textContent=`${item.name} (${item.id})`;group.append(option);
  }
  equipmentItem.append(group);
}
equipmentItem.value='1231';

for(const row of JUNGLE_LAB_OPTIONS){const option=document.createElement('option');option.value=row.key;option.textContent=`${row.key}${row.label===row.key?'':' · '+row.label} · skill ${row.skillId}`;jungleKey.append(option);}
jungleKey.value='266008:1';
for(const [key,skillId]of Object.entries(NATIVE_MINION_ATTACK_SLOTS)){
  const option=document.createElement('option');option.value=key;
  option.textContent=`${key} · ${NATIVE_WAVE_UNITS[key as keyof typeof NATIVE_WAVE_UNITS].localizedName??'Lane minion'} · ${skillId}`;
  minionKey.append(option);
}
const targetFrame=document.querySelector<HTMLInputElement>('#target-frame')!;
const cancelRun=document.querySelector<HTMLButtonElement>('#cancel-run')!;
targetFrame.max=String(SIMULATION_FRAME_LIMIT);
let session:SimulationSession,worldHero=hero.value as PickId;
let timeline:SimulationTimeline;
let activeRun:{controller:AbortController}|null=null;
function configureControls(){
  const c=session.config,combat=c.scenario.endsWith('-s2')||!!session.basic;
  hero.querySelector<HTMLOptionElement>('[value=oriel]')!.hidden=c.scenario!=='river';
  scenario.value=c.scenario;hero.value=c.hero;hero.disabled=combat;
  seed.value=String(c.seed);rank.value=String(c.rank);spinTarget.value=c.spinTarget;
  if(c.minionKey)minionKey.value=c.minionKey;
  if(c.jungleKey)jungleKey.value=c.jungleKey;
  duelTarget.value=c.duelTarget??'hero';
  if(!combat)worldHero=c.hero;
  document.querySelector<HTMLElement>('#lane-controls')!.hidden=c.scenario!=='world' && c.scenario!=='river';
  document.querySelector<HTMLElement>('#rank-control')!.hidden=!session.prepared&&!session.spin&&!session.duel;
  document.querySelector<HTMLElement>('#combat-controls')!.hidden=!session.prepared;
  document.querySelector<HTMLElement>('#cast-s1')!.hidden=c.scenario!=='angela-s2';
  for(const button of document.querySelectorAll<HTMLElement>('[data-angela-buffer],[data-angela-move]'))button.hidden=c.scenario!=='angela-s2';
  document.querySelector<HTMLElement>('#fountain-controls')!.hidden=!session.fountain;
  document.querySelector<HTMLElement>('#spin-controls')!.hidden=!session.spin;
  document.querySelector<HTMLElement>('#spin-target-control')!.hidden=!session.spin&&!session.basic;
  document.querySelector<HTMLElement>('#basic-controls')!.hidden=!session.basic;
  document.querySelector<HTMLElement>('#spell-controls')!.hidden=!session.spells;
  document.querySelector<HTMLElement>('#siege-controls')!.hidden=!session.siege;
  document.querySelector<HTMLElement>('#minion-controls')!.hidden=!session.minions;
  document.querySelector<HTMLElement>('#minion-key-control')!.hidden=!session.minions;
  document.querySelector<HTMLElement>('#jungle-controls')!.hidden=!session.jungle;
  document.querySelector<HTMLElement>('#jungle-key-control')!.hidden=!session.jungle;
  document.querySelector<HTMLElement>('#duel-controls')!.hidden=!session.duel;
  document.querySelector<HTMLElement>('#duel-target-control')!.hidden=!session.duel;
  if(session.prepared){
    const caster=session.prepared.casterHero==='angela'?'Angela':'Hou Yi';
    document.querySelector('#combat-description')!.textContent=`Controlled scene: ${caster} casts ${caster==='Angela'?'S1 (rank 1) or S2':'S2'} at stationary Arthur through the real skill path. AI, waves and regeneration are disabled; the target's movement baseline is 3600. Remove the area to isolate slow expiry.${caster==='Angela'?' Input buttons buffer skill and attack commands during startup; Direct buttons inspect skill rejection without buffering. Hold/release caster movement to test walking out of startup.':''}`;
  }
}
function reset(){
  if(scenario.value!=='river' && worldHero==='oriel')worldHero='angela';
  session=new SimulationSession({scenario:scenario.value as SimulationConfig['scenario'],hero:worldHero,
    seed:Number(seed.value),rank:Number(rank.value),spinTarget:spinTarget.value as 'hero'|'minion',minionKey:minionKey.value,jungleKey:jungleKey.value,duelTarget:duelTarget.value as DuelTargetKind});
  timeline=new SimulationTimeline(session);
  configureControls();
}
function show(message = '',difference:ReplayDifference|null=null) {
  const {game,prepared,fountain,spin,basic,spells,siege,minions,jungle,duel,totalCpuMs}=session;
  const diagnostics=game.renderState(),scene=diagnostics,state=game.snapshot();
  const data={...session.report(message,diagnostics,state),replayDifference:difference},slow=data.slow;
  if(data.tactics){
    const order=data.tactics.order;
    const orders=order
      ? `Order · ${order.intent} ${order.lane} · Allies #${order.allies.join(' and #')}`
      : data.river?'No order':'No order · Allies follow their assigned lanes';
    const river=data.river;
    document.querySelector('#lane-status')!.textContent=river
      ? orders+' · '+river.site.name+' · '+watchLabel(river)+' · Captures '+river.totals.blue+'–'+river.totals.red
      : orders;
  }
  const mismatch=document.querySelector<HTMLElement>('#replay-difference')!;
  mismatch.hidden=!difference;mismatch.textContent=difference?formatReplayDifference(difference):'';
  report.textContent = JSON.stringify(data, null, 2);
  report.dataset.receipt = JSON.stringify(data);
  document.querySelector<HTMLButtonElement>('#step-back')!.disabled=session.frames===0;
  const timelineStatus=document.querySelector<HTMLElement>('#timeline-status')!;
  timelineStatus.hidden=timeline.recordedThrough<=session.frames;
  timelineStatus.textContent=`Recorded through frame ${timeline.recordedThrough}. Forward steps retain recorded commands. A new command starts a branch here.`;
  summary.textContent = `Frame ${session.frames} · ${state.time.toFixed(2)} s simulated · ${totalCpuMs.toFixed(1)} ms CPU · ${scene.units.length} actors${message ? ' · ' + message : ''}`;
  if (slow) document.querySelector('#combat-status')!.textContent = `Control ${slow.control.active ? 'active' : 'inactive'} · ${slow.control.remainingActionMs} ms remaining. Slow ${slow.slowPercent}% · movement ${slow.movementRaw} / ${slow.baselineMovementRaw} · active areas ${slow.activeAreas}${data.casterMove?' · caster movement '+(data.casterMove.held?'held':'released'):''}`;
  if(duel){const d=data.duel!;
    const actor=(a:typeof d.player,role:string)=>{
      const name=a.hero?getHero(a.hero).name:d.targetName??'unit';
      const health=a.dead?a.hero?'dead · respawn '+Math.max(0,a.respawnSeconds).toFixed(2)+'s':'dead · reset to restore':'HP '+Math.round(a.health)+'/'+a.maximumHealth;
      const text=`${role} ${name}: ${health}`;
      return a.hero?`${text} · mana ${Math.round(a.mana)}/${a.maximumMana} · K/D ${a.kills}/${a.deaths} · gold ${a.gold} · level ${a.level} · XP ${a.xp}`:text;
    };
    document.querySelector('#duel-status')!.textContent=`${actor(d.player,'Player')}\n${actor(d.target,'Target')}\nS1 / S2 / R cooldown: ${d.player.cooldowns.map(c=>c.toFixed(2)+'s').join(' / ')}\n${d.pending.length} queued inputs${d.lastSkillResults.length?' · last skills '+d.lastSkillResults.map(r=>(r.index===2?'R':'S'+(r.index+1))+': '+(r.accepted?'accepted':'rejected')).join(', '):''}`;
    document.querySelector('#duel-hold-attack')!.textContent=d.heldAttack?'Release held attack':'Hold attack';
    document.querySelector<HTMLButtonElement>('#duel-target-die')!.disabled=duel.targetKind!=='hero';
    document.querySelector<HTMLButtonElement>('#duel-enemy-attack')!.disabled=duel.targetKind==='tower';
    document.querySelector<HTMLButtonElement>('#duel-add-minions')!.disabled=duel.targetKind!=='hero'||!!d.nearbyMinions||duel.player.dead||duel.target.dead;
    const nearbyMinions=document.querySelector<HTMLElement>('#duel-minions-status')!;
    nearbyMinions.hidden=!d.nearbyMinions;
    nearbyMinions.textContent=d.nearbyMinions?'Stationary nearby minions: '+d.nearbyMinions.map(u=>`${u.team} #${u.id} ${u.dead?'dead':Math.round(u.health)+'/'+u.maximumHealth+' HP'}`).join(' · '):'';
    for(const [kind,id,name] of [['critical','1113','critical gauntlet'],['lifesteal','1114','lifesteal scythe'],['magic-lifesteal','1217','magic lifesteal page'],['void-staff','1231','Void Staff'],['mortal-punisher','11210','Mortal Punisher'],['venomous-staff','12211','Venomous Staff']] as const){
      const quote=game.getEquipmentQuote(id),buy=document.querySelector<HTMLButtonElement>(`#duel-buy-${kind}`)!;
      buy.textContent=`Buy ${name} (${quote.price}g)`;buy.disabled=!quote.canBuy;buy.title=quote.reason;
      document.querySelector<HTMLButtonElement>(`#duel-sell-${kind}`)!.disabled=!duel.player.inventory.includes(id);
    }
    document.querySelector<HTMLButtonElement>('#duel-player-low-health')!.disabled=duel.player.dead;
    document.querySelector<HTMLButtonElement>('#duel-target-half-health')!.disabled=duel.target.dead;
    const opponentQuote=game.getEquipmentQuote('1114',duel.target.id),opponentBuy=document.querySelector<HTMLButtonElement>('#duel-opponent-buy-lifesteal')!;
    opponentBuy.textContent=`Opponent buy scythe (${opponentQuote.price}g)`;opponentBuy.disabled=duel.targetKind!=='hero'||!opponentQuote.canBuy;
    opponentBuy.title=duel.targetKind==='hero'?opponentQuote.reason:'Choose a hero target';
    document.querySelector<HTMLButtonElement>('#duel-opponent-sell-lifesteal')!.disabled=duel.targetKind!=='hero'||!duel.target.inventory.includes('1114');
    document.querySelector<HTMLButtonElement>('#duel-player-empty-mana')!.disabled=duel.player.dead||!duelUsesMagic(duel.player);
    document.querySelector<HTMLButtonElement>('#duel-opponent-empty-mana')!.disabled=duel.targetKind!=='hero'||duel.target.dead||!duelUsesMagic(duel.target);
    document.querySelector<HTMLButtonElement>('#duel-level-player')!.disabled=duel.player.dead||duel.player.level>=15;
    document.querySelector<HTMLButtonElement>('#duel-level-opponent')!.disabled=duel.targetKind!=='hero'||duel.target.dead||duel.target.level>=15;
    const opponentOption=equipmentOwner.querySelector<HTMLOptionElement>('option[value="opponent"]')!;
    opponentOption.disabled=duel.targetKind!=='hero';if(opponentOption.disabled)equipmentOwner.value='player';
    const owner=equipmentOwner.value==='opponent'?duel.target:duel.player,selected=getEquipment(equipmentItem.value)!;
    const catalogQuote=game.getEquipmentQuote(selected.id,owner.id),catalogBuy=document.querySelector<HTMLButtonElement>('#duel-buy-equipment')!,catalogSell=document.querySelector<HTMLButtonElement>('#duel-sell-equipment')!;
    catalogBuy.textContent=`Buy (${catalogQuote.price}g)`;catalogBuy.disabled=!catalogQuote.canBuy;catalogBuy.title=catalogQuote.reason;
    const owned=owner.inventory.filter(id=>id===selected.id).length;catalogSell.textContent=`Sell one (${selected.salePrice}g)`;catalogSell.disabled=!owned||!catalogQuote.canSell;
    const doomsday=game.equipmentDoomsdayState(owner.id),sparkforged=game.equipmentSparkforgedState(owner.id),savant=game.equipmentSavantState(owner.id),arcane=game.equipmentArcaneBootsState(owner.id)?.main,control=selected.id==='1422'?game.equipmentControlState(owner.id):undefined;
    document.querySelector('#duel-catalog-status')!.textContent=`${equipmentOwner.value==='opponent'?'Opponent':'Player'}: level ${owner.level} · ${owner.gold} gold · ${owner.inventory.length} items · ${owned} ${selected.name} owned · magic penetration ${game.equipmentPenetrationState(owner.id)?.magicalFlat??0} flat / ${(game.equipmentPenetrationState(owner.id)?.magicalPercent??0)/100}%${arcane?.manaAccumulatorMs!==undefined?' · next boots mana in '+(BROWSER_ARCANE_BOOTS_PROFILE.manaFrequencyMs-arcane.manaAccumulatorMs)+' ms':''}${game.equipmentResistanceState(owner.id)?' · control duration −'+game.equipmentResistanceState(owner.id)!.controlReduction17/100+'%':''}${game.equipmentFortitudeState(owner.id)?' · physical damage −'+game.equipmentFortitudeState(owner.id)!.rate/100+'%':''}${game.equipmentEternityState(owner.id)?' · critical damage '+(10000+game.equipmentEternityState(owner.id)!.bonusRaw)/100+'%':''}${savant?' · magic attack '+savant.effectivePower+' (+'+savant.finalRatio68/100+'%)':''}${doomsday?' · Doomsday '+doomsday.delivered+' extra hits / '+doomsday.hpDamage+' HP damage':''}${sparkforged?' · Sparkforged flat '+sparkforged.delivered+' hits / '+sparkforged.hpDamage+' HP · chain '+(sparkforged.chain?.damage.delivered??0)+' hits / '+(sparkforged.chain?.damage.hpDamage??0)+' HP · marks '+(sparkforged.chain?.mark?.layers??0)+'/3 · '+(sparkforged.chain?.damage.pending??0)+' pending chain damage':''}${control?' · '+(control.stunned?'stunned':control.silenced?'silenced':'controls clear'):''}${catalogQuote.reason?' · '+catalogQuote.reason:''}`;
    document.querySelector('#duel-penetration-status')!.textContent=d.penetration?
      `Magical penetration ${d.penetration.magicalPercent/100}% · target magic defense ${d.penetration.targetMagicDefense} → ${d.penetration.effectiveMagicDefense} effective · armor reduction ${(d.penetration.reductionBasisPoints/100).toFixed(2)}%`:
      'Buy Void Staff to inspect magical penetration separately from its MATK.';
    const healing=d.healingReduction;
    document.querySelector('#duel-healing-reduction-status')!.textContent=healing?
      `Healing reduction: ${healing.player?.enabled?'equipped':'unequipped'} · target Property35 ${healing.target?.percent35??0} basis points · ${healing.target?.effects.length??0} timed effects`:
      'Buy Mortal Punisher or Venomous Staff to inspect timed healing reduction.';
    document.querySelector('#duel-opponent-equipment-status')!.textContent=d.opponentEquipment?`Opponent: ${d.opponentEquipment.inventory.length} items · physical lifesteal ${d.opponentEquipment.physicalRateRaw/100}% · healed ${Math.round(d.opponentEquipment.healedPhysical)} HP`:'Choose a hero target to test opponent equipment and recovery.';
    const equipment=document.querySelector<HTMLElement>('#duel-equipment-status')!;
    equipment.textContent=d.equipment?`${d.equipment.inventory.length} items · critical ${d.equipment.critical.hits}/${d.equipment.critical.rolls} rolls · current equipment rate ${d.equipment.critical.playerExtra54/100}%${d.equipment.lifesteal?` · lifesteal ${d.equipment.lifesteal.playerExtra54/100}% · healed ${Math.round(d.playerEquipmentRecovery?.healedPhysical??d.equipment.lifesteal.appliedHealth)} HP`:''}${d.equipment.magicalLifesteal?` · magic lifesteal ${d.equipment.magicalLifesteal.playerExtra54/100}% · healed ${Math.round(d.playerEquipmentRecovery?.healedMagical??d.equipment.magicalLifesteal.appliedHealth)} HP`:''}`:'Buy a gauntlet, scythe or page with the starting gold to test critical hits or lifesteal. Purchases and sales are saved in the replay.';
  }
  if (fountain) {
    const f = data.fountain!;
    document.querySelector('#fountain-status')!.textContent = `${f.inside ? 'Inside' : 'Outside'} fountain · HP ${f.health}/${f.maximumHealth} · mana ${f.mana}/${f.maximumMana} · next query in ${f.areas[0].clock.remainingMs} ms · ${f.hpPackets} HP packets`;
  }
  if(spin){
    const s=data.spin!,cast=s.casts[0],clock=(ms:number|null|undefined)=>ms==null?'inactive':`${ms} ms`;
    document.querySelector('#spin-status')!.textContent=`Target HP ${s.targetHealth}/${s.targetMaximumHealth} · root ${clock(cast?.rootMs)} · child ${clock(cast?.childMs)} · ring ${clock(s.effects[0]?.actionMs)} · ${s.pendingHurts} pending hurt · ${s.hurtPackets} damage packets · caster ${s.animation||'ordinary'} · target ${s.targetAnimation||'ordinary'} · control ${s.targetControl?.entered?'active: '+s.targetControl.remainingActionMs+' ms remaining':'inactive'}`;
  }
  if(basic){const b=data.basic!;document.querySelector('#basic-status')!.textContent=`Target HP ${b.targetHealth}/${b.targetMaximumHealth} · ${b.pendingRoots} roots · ${b.pendingHurts} pending hurt · ${b.appliedPrimaryHurts} ordinary packets · contexts: ${b.activeHurtContexts} · replacements: ${b.hurtReplacements} · target ${b.targetAnimation||'ordinary'} · movement ${b.targetMovementRaw} · control ${b.targetControl?.entered?'active: '+b.targetControl.remainingActionMs+' ms remaining':'inactive'}`;}
  if(basic){const b=data.basic!;document.querySelector('#charge-status')!.textContent=`Ordinary selection ${b.selectedBasicSkill} · active root ${b.activeRootSkill??'inactive'} · charge indicator ${b.self?.indicatorPresent?'active':'inactive'} · self movement +${(b.self?.movementPercentBasisPoints??0)/100}% · charged root ${b.charged.playerRootMs===null?'inactive':b.charged.playerRootMs+' ms'} · base/bonus packets ${b.charged.appliedBaseRequests}/${b.charged.appliedBonusRequests} · rejected contexts ${b.charged.rejected}`;}
  if(spells){const s=data.spells!;
    document.querySelector('#spell-status')!.textContent=`Recall ${s.recall.active?s.recall.actionMs+' / '+s.recall.channelMs+' ms':'inactive'} · ${s.recall.returned} returns · ${s.recall.cancelled} cancellations · Recovery effect ${s.recovery.effectMs===null?'inactive':s.recovery.effectMs+' ms'} · cooldown ${s.recovery.cooldownMs} ms · ${s.recovery.healthRequests} HP packets · HP ${s.health}/${s.maximumHealth} · mana ${s.mana}/${s.maximumMana} · shield ${s.shield}${s.movePending?' · movement queued':''}`;
  }
  if(siege){const s=data.siege!,d=s.latestDamage;
    document.querySelector('#siege-status')!.textContent=`${s.targetKind==='base'?'Crystal':'Tower'} HP ${s.targetHealth}/${s.targetMaximumHealth} · ${s.logicalTimeMs} ms · counted minions ${s.controller?.counter??'retired'} · ${s.scans} scans · basic block ${s.basicProtection?.block15c??0}, reduction ${s.basicProtection?.reduction18c??0}/10000 · ${s.damageRequests} damage requests${d?' · last packet '+d.before+' → '+d.after+' (block '+d.block+', reduction '+d.reduction+'/10000, slot '+d.originatingSlot+')':''}${s.attackPending?' · attack queued':''}`;
    document.querySelector('#siege-auto-attack')!.textContent=s.autoAttack?'Release attack input':'Hold attack input';
  }
  if(minions){const m=data.minions!,a=m.attacks,root=a.roots[0];
    document.querySelector('#minion-status')!.textContent=`Target HP ${m.targetHealth}/${m.targetMaximumHealth} · selected skill ${m.selectedSkillId} · range ${m.searchRangeRaw} · root ${root?root.skillId+' at '+root.rootMs+' ms':'inactive'} · ${a.releases} releases · ${a.projectiles} projectiles · ${a.appliedHurts} damage requests · source ${m.sourceDead?'dead':m.sourceAnimation||'ordinary'}${m.attackPending?' · attack queued':''}`;
    document.querySelector('#minion-status')!.textContent+=` · skill gate: ${minions.attackReadiness()}`;
    if(m.sourceRestriction)document.querySelector('#minion-status')!.textContent+=` · source restriction ${m.sourceRestriction.active?'active: '+m.sourceRestriction.remainingActionMs+' Action ms left':m.sourceRestriction.effects?.length?'pending':'released'}`;
    document.querySelector<HTMLButtonElement>('#minion-hero-attack')!.disabled=minions.target.heroId!=='arthur'||m.sourceDead||m.targetDead;
    document.querySelector<HTMLButtonElement>('#minion-hero-ultimate')!.disabled=minions.target.heroId!=='arthur'||m.sourceDead||m.targetDead;
    const ultimateStatus=document.querySelector<HTMLElement>('#minion-ultimate-status')!,ultimate=m.heroUltimate;
    ultimateStatus.hidden=!ultimate;ultimateStatus.textContent=ultimate?`Arthur ultimate · ${ultimate.accepted} accepted / ${ultimate.attempts} requests · ${ultimate.lastAccepted?'last request accepted':'last request rejected'} · root ${ultimate.playerRootMs===null?'inactive':ultimate.playerRootMs+' ms'} · ${ultimate.pendingFields} fields · hero target HP ${ultimate.targetHealth} · minion control ${ultimate.sourceControls.length?ultimate.sourceControls.map(t=>t.startsWith('knock:')?'knockup':'hurt').join(', '):'none'} · height ${ultimate.sourceElevationRaw} raw · cooldown ${ultimate.cooldownMs/1000}s`:'';
    if(m.heroAttack)document.querySelector('#minion-status')!.textContent+=m.heroAttack.pending?' · Arthur attack queued':m.heroAttack.controls.length?' · Arthur hit reaction: '+m.heroAttack.controls[0].remainingActionMs+' Action ms left':'';
    document.querySelector<HTMLButtonElement>('#minion-source-forbid')!.disabled=minions.sightRaw===null||m.sourceDead;
    document.querySelector('#minion-auto-attack')!.textContent=m.autoAttack?'Release repeated attacks':'Repeat attacks';
    document.querySelector('#minion-ai-toggle')!.textContent=m.ai?.enabled?'Stop minion AI':'Run minion AI';
    const name=(id:number|null)=>m.ai?.targets.find(t=>t.id===id)?.label??'none';
    const aiStatus=document.querySelector<HTMLElement>('#minion-ai-status')!;
    aiStatus.hidden=!m.ai;aiStatus.textContent=m.ai?`Bot ${m.ai.enabled?'running':'stopped'} · ${m.ai.sightRaw===null?'siege selection is provisional':'configured sight '+m.ai.sightRaw/1000+'m'} · next candidate ${name(m.ai.nextCandidateId)}${m.ai.behavior?' · selected '+name(m.ai.behavior.targetId):''}${m.ai.approachTargetId===undefined?'':' · chasing '+name(m.ai.approachTargetId)} · active attack target ${name(m.ai.activeTargetId)}${m.ai.agent?' · Actor '+m.ai.agent.lastFrame+': AI '+(m.ai.agent.treeStepped?'stepped':'held')+' · tree step '+m.ai.behavior!.clock.currentD8:''}`:'';
    document.querySelector<HTMLButtonElement>('#minion-target-boundary')!.disabled=minions.sightRaw===null;
    document.querySelector<HTMLButtonElement>('#minion-priority-target')!.disabled=minions.sightRaw===null;
    document.querySelector<HTMLButtonElement>('#minion-route-next')!.disabled=!m.route||m.sourceDead||m.route.waypointIndex>=m.route.waypointCount-1;
    const routeStatus=document.querySelector<HTMLElement>('#minion-route-status')!;
    routeStatus.hidden=!m.route;routeStatus.textContent=m.route?`Red top route ${m.route.attackRouteId} · goal ${m.route.waypointIndex+1} / ${m.route.waypointCount} · raw position ${m.ai!.sourcePositionRaw.x}, ${m.ai!.sourcePositionRaw.z}`:'';
  }
  if(jungle){const j=data.jungle!,root=j.roots[0],slot=j.slots[0];
    document.querySelector('#jungle-status')!.textContent=`${j.sourceName} · HP ${j.sourceHealth}/${j.sourceMaximumHealth} · player HP ${j.targetHealth}/${j.targetMaximumHealth} · skill gate: ${j.readiness} · selected ${slot?.selectedSkill??j.initialSkillId} · root ${root?root.skillId+' at '+root.localMs+' ms':'inactive'} · ${j.projectiles.length} projectiles · ${j.damageChildren.length} damage children · ${j.damageRequests} damage requests · ${j.interruptedRoots} interruptions · replacement ${slot?.remainingMs==null?'inactive':slot.remainingMs+' ms'} · height ${j.sourceElevationRaw} raw${j.attackPending?' · attack queued':''}`;
    document.querySelector('#jungle-repeat')!.textContent=j.repeat?'Release repeated attacks':'Repeat attacks';
    document.querySelector('#jungle-ai-toggle')!.textContent=j.aiEnabled?'Stop jungle AI':'Run jungle AI';
    document.querySelector<HTMLButtonElement>('#jungle-hero-ultimate')!.disabled=jungle.target.heroId!=='arthur'||j.sourceDead||j.targetDead;
    const status=document.querySelector<HTMLElement>('#jungle-ultimate-status')!,u=j.ultimate;
    status.hidden=!u;status.textContent=u?`Arthur ultimate · ${u.accepted} accepted / ${u.attempts} requests · root ${u.playerRootMs===null?'inactive':u.playerRootMs+' ms'} · fields ${u.pendingFields} · source controls ${j.sourceControls.length?j.sourceControls.join(', '):'none'} · cooldown ${u.cooldownMs/1000}s`:'';
  }
  ctx.clearRect(0, 0, map.width, map.height);ctx.textAlign='left';
  const combatSource=minions?.source??jungle?.source;
  const combatPixelScale=combatSource||duel?map.width/(map.clientWidth||map.width):1;
  ctx.lineWidth=combatPixelScale;
  const controlled = prepared || fountain || spin || basic || spells || siege || minions || jungle || duel;
  const duelCenter=duel?{x:(duel.player.pos.x+duel.target.pos.x)/2,y:(duel.player.pos.y+duel.target.pos.y)/2}:undefined;
  const controlledCenter=siege?.region.center??combatSource?.pos??duelCenter??scene.player.pos;
  const mapPoint = (pos: {x: number; y: number}) => controlled
    ? {x: map.width / 2 + (pos.x - controlledCenter.x) / 480 * map.width, y: map.height / 2 + (pos.y - controlledCenter.y) / 480 * map.width}
    : {x: pos.x / scene.world.width * map.width, y: pos.y / scene.world.height * map.height};
  if(data.river){
    const w=data.river,p=mapPoint(w.site.pos);
    ctx.strokeStyle=w.owner==='red'?'#ff8585':w.owner==='blue'?'#72deee':'#ffd083';
    ctx.beginPath();ctx.ellipse(p.x,p.y,riverRadius*1.5*map.width/scene.world.width,riverRadius*map.height/scene.world.height,0,0,2*Math.PI);ctx.stroke();
    ctx.fillStyle=ctx.strokeStyle;ctx.fillText(w.site.name+' · '+w.seconds+'s',p.x+8,p.y-12);
  }
  if(minions&&data.minions?.route){const points=minions.source.routePoints!,current=data.minions.route.waypointIndex;
    ctx.beginPath();points.forEach((p,i)=>{const q=mapPoint(p);if(i===0)ctx.moveTo(q.x,q.y);else ctx.lineTo(q.x,q.y);});ctx.strokeStyle='#63869b';ctx.stroke();
    points.forEach((p,i)=>{const q=mapPoint(p);ctx.fillStyle=i===current?'#ffe382':'#63869b';ctx.beginPath();ctx.arc(q.x,q.y,(i===current?5:3)*combatPixelScale,0,Math.PI*2);ctx.fill();
      if(q.x>=0&&q.x<=map.width&&q.y>=0&&q.y<=map.height){ctx.font=`${14*combatPixelScale}px system-ui`;ctx.fillText('Waypoint '+(i+1),q.x+10*combatPixelScale,q.y-10*combatPixelScale);}
    });
  }
  if (fountain) {
    const {center, radiusX, radiusY} = fountain.region, point = mapPoint(center), scale = map.width / 480;
    ctx.beginPath(); ctx.ellipse(point.x, point.y, radiusX * scale, radiusY * scale, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#20675055'; ctx.fill(); ctx.strokeStyle = '#8edabb'; ctx.stroke();
  }
  if(siege){const {center,radiusX,radiusY}=siege.region,point=mapPoint(center),scale=map.width/480;
    ctx.beginPath();ctx.ellipse(point.x,point.y,radiusX*scale,radiusY*map.height/480,0,0,Math.PI*2);ctx.strokeStyle='#e6ba57';ctx.stroke();
  }
  if(spin)for(const area of scene.areas)if(area.nativeSpin){const point=mapPoint(area.pos),scale=map.width/480;
    ctx.beginPath();ctx.ellipse(point.x,point.y,spin.ringRadius.x*scale,spin.ringRadius.y*scale,0,0,Math.PI*2);ctx.strokeStyle='#e6ba57';ctx.stroke();}
  if(combatSource||duel)for(const projectile of scene.projectiles){const p=mapPoint(projectile.pos);ctx.fillStyle='#e6ba57';ctx.beginPath();ctx.arc(p.x,p.y,3,0,Math.PI*2);ctx.fill();}
  if(minions&&data.minions?.ai?.sightRaw){const source=mapPoint(minions.source.pos),a=data.minions.ai.sourcePositionRaw,r=data.minions.ai.sightRaw;
    const x=mapPoint(sourceToSimulation({x:(a.x+r)/1000,z:a.z/1000})),z=mapPoint(sourceToSimulation({x:a.x/1000,z:(a.z+r)/1000}));
    ctx.beginPath();ctx.ellipse(source.x,source.y,Math.abs(x.x-source.x),Math.abs(z.y-source.y),0,0,Math.PI*2);ctx.strokeStyle='#8edabb';ctx.stroke();
  }
  const combatUltimate=data.minions?.heroUltimate??data.jungle?.ultimate;
  if(combatUltimate)for(const field of combatUltimate.fieldSectors){
    const a=field.centerRaw,r=field.radiusRaw,center=mapPoint(sourceToSimulation({x:a.x/1000,z:a.z/1000}));
    const x=mapPoint(sourceToSimulation({x:(a.x+r)/1000,z:a.z/1000})),z=mapPoint(sourceToSimulation({x:a.x/1000,z:(a.z+r)/1000}));
    ctx.beginPath();ctx.ellipse(center.x,center.y,Math.abs(x.x-center.x),Math.abs(z.y-center.y),0,0,Math.PI*2);ctx.strokeStyle='#e6ba57';ctx.stroke();
  }
  for (const unit of scene.units) {
    if (unit.dead) continue;
    ctx.fillStyle = unit.player ? '#ffe382' : unit.team === 'blue' ? '#6bd5fa' : unit.team === 'red' ? '#ff7f87' : '#8c9ca7';
    const {x, y} = mapPoint(unit.pos);
    ctx.beginPath(); ctx.arc(x, y, (unit.player ? 5 : unit.kind === 'hero' ? 4 : 2.5)*combatPixelScale, 0, Math.PI * 2); ctx.fill();
    if (prepared) { ctx.font = '14px system-ui'; ctx.fillText(unit.player ? 'Arthur target' : prepared.casterHero === 'angela' ? 'Angela caster' : 'Hou Yi caster', x + 10, y - 10); }
    if(siege){ctx.font='14px system-ui';ctx.fillText(unit.player?'Player':unit.kind==='minion'?'Lane minion':unit.kind==='base'?'Crystal':'Tower',x+10,y-10);}
    if(combatSource){const source=unit.id===combatSource.id,label=data.minions?.ai?.targets.find(t=>t.id===unit.id)?.label,ultimateTarget=unit.id===(data.minions?.heroUltimate??data.jungle?.ultimate)?.targetId;
      ctx.font=`${14*combatPixelScale}px system-ui`;ctx.textAlign=source?'right':'left';
      const text=source?jungle?'Jungle source':'Lane minion':ultimateTarget?'Ultimate target':unit.player&&combatUltimate?'Arthur':jungle?'Player':label?'Target '+label:'Target';
      const labelX=source?x-10*combatPixelScale:Math.max(6*combatPixelScale,Math.min(x+10*combatPixelScale,map.width-ctx.measureText(text).width-6*combatPixelScale));
      const below=source?!!data.minions?.route:ultimateTarget||label!==undefined&&label!=='A';
      if(x>=0&&x<=map.width&&y>=0&&y<=map.height)ctx.fillText(text,labelX,y+(below?22:-10)*combatPixelScale);
    }
    if (fountain) {ctx.font = '14px system-ui'; ctx.fillText('Player', x + 10, y - 10);}
    if(duel){
      const nearby=unit.id!==duel.player.id&&unit.id!==duel.target.id;
      const nearbyIndex=data.duel!.nearbyMinions?.findIndex(minion=>minion.id===unit.id)??0;
      ctx.font=`${14*combatPixelScale}px system-ui`;ctx.textAlign=nearby?'center':unit.player?'right':'left';
      ctx.fillText(nearby?'#'+unit.id:unit.player?'Player':'Target',x+(nearby?0:unit.player?-10:10)*combatPixelScale,y+(nearby?22+(nearbyIndex%2)*18:-10)*combatPixelScale);
    }
    if (spells) {ctx.font='14px system-ui';ctx.fillText(unit.player?'Player':unit.team==='blue'?'Ally':unit.kind==='monster'?'Jungle source':'Hero source',x+10,y-10);}
    if(spin||basic){ctx.font='24px system-ui';ctx.textAlign=unit.player?'right':'left';ctx.fillText(unit.player?'Arthur':basic&&unit.heroId==='arthur'?'Ally':'Target',x+(unit.player?-16:16),y+(unit.player?-18:28));}
  }
}
function stopRun(){const previous=activeRun;activeRun=null;previous?.controller.abort();cancelRun.hidden=true;return !!previous;}
function action(run: () => void) {
  if(stopRun())show(`Run stopped at frame ${session.frames}`);
  try { run(); } catch (error) { summary.textContent = error instanceof Error ? error.message : String(error); }
}
function startTask(label:string,work:(options:SimulationRunOptions)=>Promise<{message:string;session?:SimulationSession;timeline?:SimulationTimeline;difference?:ReplayDifference|null}>){
  action(()=>{
    const job={controller:new AbortController()};activeRun=job;cancelRun.hidden=false;show(label);
    void work({signal:job.controller.signal,onProgress:frame=>{if(activeRun===job)summary.textContent=`${label} · frame ${frame}`;}}).then(result=>{
      if(activeRun!==job)return;
      activeRun=null;cancelRun.hidden=true;
      if(result.session){session=result.session;timeline=result.timeline??new SimulationTimeline(session);}
      configureControls();show(result.message,result.difference);
    }).catch(error=>{
      if(activeRun!==job)return;
      stopRun();show();summary.textContent=error instanceof Error?error.message:String(error);
    });
  });
}
function advanceTo(frame:number){
  const current=timeline;
  startTask(`Running to frame ${frame}`,async options=>{
    const status=await current.seek(frame,options),session=current.session;
    return{session,timeline:current,message:status==='ended'?`Match ended at frame ${session.frames}`:`Reached frame ${session.frames}`};
  });
}
function replayResult(result:Awaited<ReturnType<typeof replaySimulation>>){
  return{session:result.session,message:result.matched===null?'Replay loaded':result.matched?'Replay matched':'Replay mismatch',difference:result.difference};
}
cancelRun.addEventListener('click',()=>action(()=>show(`Run cancelled at frame ${session.frames}`)));
document.querySelector('#reset')!.addEventListener('click', () => action(() => { reset(); show(); }));
scenario.addEventListener('change', () => action(() => { reset(); show(); }));
rank.addEventListener('change', () => action(() => { reset(); show(); }));
spinTarget.addEventListener('change',()=>action(()=>{reset();show();}));
minionKey.addEventListener('change',()=>action(()=>{reset();show();}));
jungleKey.addEventListener('change',()=>action(()=>{reset();show();}));
duelTarget.addEventListener('change',()=>action(()=>{reset();show();}));
hero.addEventListener('change', () => action(() => { worldHero = hero.value as PickId; reset(); show(); }));
for(const id of ['hold-caster-move','release-caster-move','buffer-s1','buffer-s2','buffer-r','buffer-basic','cast-s1','cast-s2','remove-pool','enter-fountain','leave-fountain','drain-resources','cast-spin','move-spin-caster','attack-once','ally-attack','cast-charge','recall','recover','recall-move','recall-hero-hit','recall-monster-hit','recall-ally-hit'] as const)
  document.querySelector('#'+id)!.addEventListener('click',()=>action(()=>show(timeline.command(id))));
for(const kind of ['siege-attack','siege-auto-attack','siege-minion-enter','siege-minion-leave','siege-minion-die'] as const)
  document.querySelector('#'+kind)!.addEventListener('click',()=>action(()=>show(timeline.command(kind))));
for(const kind of Object.keys(laneActions) as (keyof typeof laneActions)[])
  document.querySelector('#'+kind)!.addEventListener('click',()=>action(()=>show(timeline.command(kind))));
for(const kind of MINION_COMMANDS)
  document.querySelector('#'+kind)!.addEventListener('click',()=>action(()=>show(timeline.command(kind))));
for(const kind of JUNGLE_COMMANDS)
  document.querySelector('#'+kind)!.addEventListener('click',()=>action(()=>show(timeline.command(kind))));
for(const kind of DUEL_COMMANDS)
  document.querySelector('#'+kind)!.addEventListener('click',()=>action(()=>show(timeline.command(kind,
    kind==='duel-buy-equipment'||kind==='duel-sell-equipment'?{itemId:equipmentItem.value,owner:equipmentOwner.value==='opponent'?'opponent':'player'}:undefined))));
for(const select of [equipmentOwner,equipmentItem])select.addEventListener('change',()=>show());
document.querySelector('#siege-before-deadline')!.addEventListener('click',()=>advanceTo(3636));
document.querySelector('#siege-after-deadline')!.addEventListener('click',()=>advanceTo(3637));
document.querySelector('#step')!.addEventListener('click',()=>advanceTo(session.frames+1));
document.querySelector('#step-back')!.addEventListener('click',()=>advanceTo(Math.max(0,session.frames-1)));
for(const [id,count] of [['second',16],['minute',910]] as const)
  document.querySelector('#'+id)!.addEventListener('click',()=>advanceTo(session.frames+count));
document.querySelector('#run-to-frame')!.addEventListener('submit',event=>{event.preventDefault();advanceTo(targetFrame.valueAsNumber);});
document.querySelector('#replay')!.addEventListener('click',()=>{
  const recipe=session.toReplay();startTask('Replaying saved scenario',async options=>replayResult(await replaySimulation(recipe,options)));
});
document.querySelector('#save-replay')!.addEventListener('click',()=>action(()=>{
  const url=URL.createObjectURL(new Blob([JSON.stringify(session.toReplay(),null,2)+'\n'],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download=`${session.config.scenario}-replay.json`;
  link.click();URL.revokeObjectURL(url);show('Replay saved');
}));
const replayFile=document.querySelector<HTMLInputElement>('#replay-file')!;
document.querySelector('#load-replay')!.addEventListener('click',()=>action(()=>replayFile.click()));
replayFile.addEventListener('change',()=>{
  const file=replayFile.files?.[0];replayFile.value='';if(!file)return;
  startTask('Loading replay',async options=>{
    if(file.size>12_000_000)throw Error('Replay file exceeds12MB');
    const text=await file.text();if(options.signal.aborted)return{message:'Replay cancelled'};
    return replayResult(await replaySimulation(JSON.parse(text),options));
  });
});
const initialScenario = new URLSearchParams(location.search).get('scenario');
if (initialScenario === 'river' || initialScenario === 'angela-s2' || initialScenario === 'hou-yi-s2' || initialScenario === 'fountain' || initialScenario === 'arthur-s2'||initialScenario==='arthur-basic'||initialScenario==='recall-recovery'||initialScenario==='tower-siege'||initialScenario==='crystal-siege'||initialScenario==='minion-basic'||initialScenario==='jungle-attack'||initialScenario==='hero-duel') scenario.value = initialScenario;
const initialHero=new URLSearchParams(location.search).get('hero');
if(initialHero==='arthur'||initialHero==='angela'||initialHero==='hou-yi'||(initialHero==='oriel'&&scenario.value==='river')){hero.value=initialHero;worldHero=initialHero;}
const initialMinionKey=new URLSearchParams(location.search).get('minionKey');
if(initialMinionKey&&Object.hasOwn(NATIVE_MINION_ATTACK_SLOTS,initialMinionKey))minionKey.value=initialMinionKey;
const initialJungleKey=new URLSearchParams(location.search).get('jungleKey');
if(configuredJungleLabKey(initialJungleKey))jungleKey.value=initialJungleKey;
const initialDuelTarget=new URLSearchParams(location.search).get('duelTarget');
if(initialDuelTarget&&['hero','minion','jungle','tower'].includes(initialDuelTarget))duelTarget.value=initialDuelTarget;
reset(); show();
