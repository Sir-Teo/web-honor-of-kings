import { Game } from '../../src/game';
import {getEquipment} from '../../src/items';
import {nativeArmorStage,NATIVE_DAMAGE_TYPE} from '../../src/native-mitigation';
import {getHero,type HeroId} from '../../src/heroes';
import {BROWSER_MANA_REGENERATION_PROFILE} from '../../src/browser-mana-regeneration-profile';
import type { PlayerInputCommand } from '../../src/browser-player-input';
import { BROWSER_PLAYER_INPUT_CAPACITY } from '../../src/browser-combat-controls';
import { sourceToSimulation } from '../../src/native-layout';
import {configuredJungleLabSpawn} from './jungle-attack-scenario';
import type {BrowserJungleSpawn} from '../../src/browser-jungle-camps';
export type DuelTargetKind='hero'|'minion'|'jungle'|'tower';
export interface DuelEquipmentSelection {itemId:string;owner:'player'|'opponent'}

type ViewUnit = ReturnType<Game['sceneState']>['units'][number];
type Unit = { -readonly [K in keyof ViewUnit]: ViewUnit[K] };
export function duelUsesMagic(unit:Pick<Unit,'heroId'>){
  return !!unit.heroId&&BROWSER_MANA_REGENERATION_PROFILE.rows[getHero(unit.heroId).officialId as 142|166|169].energyType===0;
}
type PreparedGame = {
  player: Unit; units: Unit[];
  basicAttack(source: Unit, target: Unit): void;
  killUnit(source: Unit, target: Unit): void;
  gainXp(unit:Unit,amount:number):void;
  updateBot(unit: Unit): void;
  updateStructure(unit:Unit):void;
  advanceHeroRegeneration(): void; advanceManaRegeneration(): void;
  deliverArthurPassive(): void; advanceArthurPassiveActions(): void;
  waveScheduler: { update: () => never[]; nextBatchSeconds: number };
  jungleCamps: { advanceTo: () => never[] };
  spawnNativeMinion(request:{team:'blue'|'red';lane:'top';unitKey:'166000:1';waveId:number;slotIndex:number}):void;
  spawnBrowserJungleMonster(spawn:BrowserJungleSpawn):void;
};

export const DUEL_COMMANDS = [
  'duel-attack', 'duel-hold-attack', 'duel-s1', 'duel-s2', 'duel-r',
  'duel-target-near', 'duel-target-far', 'duel-target-side', 'duel-add-minions', 'duel-low-health', 'duel-enemy-attack',
  'duel-player-die', 'duel-target-die', 'duel-recall', 'duel-recovery', 'duel-flash',
  'duel-buy-critical', 'duel-sell-critical', 'duel-buy-lifesteal', 'duel-sell-lifesteal', 'duel-player-low-health', 'duel-buy-magic-lifesteal', 'duel-sell-magic-lifesteal',
  'duel-level-player', 'duel-level-opponent',
  'duel-player-empty-mana', 'duel-opponent-empty-mana',
  'duel-buy-equipment', 'duel-sell-equipment',
  'duel-buy-void-staff', 'duel-sell-void-staff',
  'duel-buy-mortal-punisher', 'duel-sell-mortal-punisher', 'duel-buy-venomous-staff', 'duel-sell-venomous-staff',
  'duel-opponent-buy-lifesteal', 'duel-opponent-sell-lifesteal', 'duel-target-half-health', 'duel-fund-equipment',
] as const;
export type DuelCommand = typeof DUEL_COMMANDS[number];

/** One hero and a configured target; explicit lab placement/ranks and
 * stationary opponent. Combat, input order, cooldowns and respawns use Game. */
export class HeroDuelScenario {
  readonly game: Game;
  readonly player: Unit;
  readonly target: Unit;
  private readonly pending: PlayerInputCommand[] = [];
  private heldAttack = false;
  private enemyAttackPending = false;
  private lastSkillResults: { index: number; accepted: boolean }[] = [];
  private lastBatch: PlayerInputCommand[] = [];
  private equipmentTouched = false;
  private lifestealTouched = false;
  private magicalLifestealTouched = false;
  private opponentEquipmentTouched = false;
  private healingReductionTouched = false;
  private penetrationTouched = false;
  private catalogEquipmentTouched = false;
  private resistanceTouched = false;
  private nearbyMinions: Unit[] | null = null;

  constructor(hero: HeroId, rank: number,readonly targetKind:DuelTargetKind='hero') {
    this.game = new Game(hero);
    const f = this.game as unknown as PreparedGame;
    this.player = f.player;
    if(targetKind==='minion'){
      f.spawnNativeMinion({team:'red',lane:'top',unitKey:'166000:1',waveId:0,slotIndex:0});this.target=f.units.at(-1)!;
    }else if(targetKind==='jungle'){
      const spawn=configuredJungleLabSpawn('266010:1');if(!spawn)throw Error('Configured duel jungle spawn missing');
      f.spawnBrowserJungleMonster(spawn);this.target=f.units.at(-1)!;
    }else this.target=f.units.find(u=>targetKind==='tower'?u.kind==='tower'&&u.team==='red'&&u.towerOrder===2:
      u.kind==='hero'&&u.team==='red'&&u.heroId!==hero)!;
    if(!this.target)throw Error('Configured duel target missing');
    f.units = [this.player, this.target];
    this.player.pos = sourceToSimulation({ x: -20, z: -20 });
    this.target.pos = sourceToSimulation({ x: -18.5, z: -20 });
    if(targetKind!=='hero')this.player.nativeElevation=this.target.nativeElevation=0; // Prepared flat lab placement.
    this.player.spawn = { ...this.player.pos }; this.target.spawn = { ...this.target.pos };
    this.player.skillRanks = [rank, rank, Math.min(3, rank)];
    f.updateBot = unit => {
      if (unit !== this.target || !this.enemyAttackPending) return;
      this.enemyAttackPending = false;
      if (!this.player.dead && Math.hypot(unit.pos.x - this.player.pos.x, unit.pos.y - this.player.pos.y) <= unit.range) {
        f.basicAttack(unit, this.player);
      }
    };
    f.updateStructure=()=>{};
    f.advanceHeroRegeneration = f.advanceManaRegeneration = f.deliverArthurPassive = f.advanceArthurPassiveActions = () => {};
    f.waveScheduler = { update: () => [], nextBatchSeconds: Infinity };
    f.jungleCamps.advanceTo = () => [];
    this.prepareInput();
  }

  prepareInput() {
    this.game.setInput({ move: { x: 0, y: 0 }, aim: { x: this.target.pos.x - this.player.pos.x, y: this.target.pos.y - this.player.pos.y },
      pointerWorld: { ...this.target.pos }, attack: this.heldAttack && this.pending.length === 0, targetMode: 'all' });
  }

  advanceLogic(deltaMs: number) {
    if (!this.pending.length) return this.game.updateNativeLogic(deltaMs);
    const results: { index: number; accepted: boolean }[] = [];
    const advanced = this.game.updateNativeLogic(deltaMs, this.pending, (index, accepted) => results.push({ index, accepted }));
    if (advanced && this.pending.length) {
      this.lastBatch = this.pending.slice(); this.lastSkillResults = results;
      this.pending.length = 0;
    }
    return advanced;
  }

  command(kind: DuelCommand,selection?:DuelEquipmentSelection) {
    if(kind==='duel-add-minions'){
      if(this.targetKind!=='hero')return 'Nearby minions require a hero duel';
      if(this.nearbyMinions)return 'Nearby minions already added; reset to restore them';
      if(this.player.dead||this.target.dead)return 'Both heroes must be alive to add nearby minions';
      const f=this.game as unknown as PreparedGame,zero=sourceToSimulation({x:0,z:0});
      this.nearbyMinions=[];
      for(const anchor of [this.player,this.target])for(let slot=0;slot<2;slot++){
        f.spawnNativeMinion({team:anchor.team as 'blue'|'red',lane:'top',unitKey:'166000:1',waveId:0,slotIndex:slot});
        const minion=f.units.at(-1)!,offset=sourceToSimulation({x:(slot+1)*1.5*(anchor===this.player?-1:1),z:0});
        minion.pos={x:anchor.pos.x+offset.x-zero.x,y:anchor.pos.y+offset.y-zero.y};
        minion.spawn={...minion.pos};minion.nativeElevation=0;
        this.nearbyMinions.push(minion);
      }
      return 'Added two stationary configured minions behind each hero; reset to restore the single-target duel';
    }
    if(kind==='duel-player-empty-mana'||kind==='duel-opponent-empty-mana'){
      const unit=kind==='duel-player-empty-mana'?this.player:this.target;
      if(unit.kind!=='hero')return 'Mana preparation requires a hero';
      if(unit.dead)return 'Hero is dead; step through respawn or reset';
      if(!duelUsesMagic(unit))return 'Hero has no Magic resource';
      unit.mana=0;return 'Prepared empty mana; equipment passives remain active';
    }
    if(kind==='duel-level-player'||kind==='duel-level-opponent'){
      const unit=kind==='duel-level-player'?this.player:this.target;
      if(unit.kind!=='hero')return 'Level preparation requires a hero';
      if(unit.dead)return 'Hero is dead; step through respawn or reset';
      if(unit.level>=15)return 'Hero is already at the configured level cap';
      const amount=Math.max(0,unit.xpNext-unit.xp);(this.game as unknown as PreparedGame).gainXp(unit,amount);
      return `Prepared ${amount} XP through Game; hero is now level ${unit.level}`;
    }
    if(kind==='duel-buy-equipment'||kind==='duel-sell-equipment'){
      if(!selection||!getEquipment(selection.itemId))throw Error('Known catalog equipment required');
      const unit=selection.owner==='player'?this.player:this.target;
      if(unit.kind!=='hero')return 'Opponent equipment requires a hero target';
      this.catalogEquipmentTouched=true;
      const item=getEquipment(selection.itemId)!;if(item.id==='1422')this.resistanceTouched=true;
      if(kind==='duel-buy-equipment'){
        const quote=this.game.getEquipmentQuote(item.id,unit.id);
        return this.game.buyItem(item.id,unit.id)?`${selection.owner==='player'?'Player':'Opponent'} bought ${item.name} through Game`:quote.reason;
      }
      const index=unit.inventory.lastIndexOf(item.id);
      return index>=0&&this.game.sellItem(index,unit.id)?`${selection.owner==='player'?'Player':'Opponent'} sold one ${item.name} through Game`:`No ${item.name} to sell`;
    }
    if(kind==='duel-buy-void-staff'||kind==='duel-sell-void-staff'){
      this.penetrationTouched=true;
      if(kind==='duel-buy-void-staff'){
        const quote=this.game.getEquipmentQuote('1231');return this.game.buyItem('1231')?'Bought Void Staff through Game':quote.reason;
      }
      const index=this.player.inventory.lastIndexOf('1231');
      return index>=0&&this.game.sellItem(index)?'Sold one Void Staff through Game':'No Void Staff to sell';
    }
    if(kind==='duel-buy-mortal-punisher'||kind==='duel-sell-mortal-punisher'||kind==='duel-buy-venomous-staff'||kind==='duel-sell-venomous-staff'){
      this.healingReductionTouched=true;
      const mortal=kind.endsWith('mortal-punisher'),id=mortal?'11210':'12211',name=mortal?'Mortal Punisher':'Venomous Staff';
      if(kind.startsWith('duel-buy-')){
        const quote=this.game.getEquipmentQuote(id);return this.game.buyItem(id)?`Bought ${name} through Game`:quote.reason;
      }
      const index=this.player.inventory.lastIndexOf(id);
      return index>=0&&this.game.sellItem(index)?`Sold one ${name} through Game`:`No ${name} to sell`;
    }
    if(kind==='duel-fund-equipment'){
      for(const hero of [this.player,this.target])if(hero.kind==='hero')hero.gold+=3000;
      return 'Prepared 3,000 additional gold per hero; purchases retain real prices and inventory rules';
    }
    if(kind==='duel-target-half-health'){
      if(this.target.dead)return 'Target is dead; step through respawn or reset';
      this.target.hp=Math.trunc(this.target.maxHp/2);return 'Target prepared at half HP to inspect recovery';
    }
    if(kind==='duel-opponent-buy-lifesteal'||kind==='duel-opponent-sell-lifesteal'){
      if(this.target.kind!=='hero')return 'Opponent equipment requires a hero target';
      this.opponentEquipmentTouched=true;
      if(kind==='duel-opponent-buy-lifesteal'){
        const quote=this.game.getEquipmentQuote('1114',this.target.id);
        return this.game.buyItem('1114',this.target.id)?'Opponent bought Vampiric Scythe through Game':quote.reason;
      }
      const index=this.target.inventory.lastIndexOf('1114');
      return index>=0&&this.game.sellItem(index,this.target.id)?'Opponent sold one Vampiric Scythe through Game':'Opponent has no scythe to sell';
    }
    if(kind==='duel-buy-critical'||kind==='duel-sell-critical'||kind==='duel-buy-lifesteal'||kind==='duel-sell-lifesteal'||kind==='duel-buy-magic-lifesteal'||kind==='duel-sell-magic-lifesteal'){
      this.equipmentTouched=true;
      const magical=kind.endsWith('magic-lifesteal'),lifesteal=!magical&&kind.endsWith('lifesteal');
      const id=magical?'1217':lifesteal?'1114':'1113',name=magical?'Mystic Page':lifesteal?'Vampiric Scythe':'Pugilist’s Gauntlet';
      if(magical)this.magicalLifestealTouched=true;
      if(lifesteal)this.lifestealTouched=true;
      if(kind.startsWith('duel-buy-')){
        const quote=this.game.getEquipmentQuote(id);
        return this.game.buyItem(id)?`Bought ${name} through Game`:quote.reason;
      }
      const index=this.player.inventory.lastIndexOf(id);
      return index>=0&&this.game.sellItem(index)?`Sold one ${name} through Game`:`No ${name} to sell`;
    }
    if(kind==='duel-player-low-health'){
      if(this.player.dead)return 'Player is dead; step through respawn or reset';
      this.player.hp=Math.trunc(this.player.maxHp/2);return 'Player prepared at half HP to inspect recovery';
    }
    if (kind === 'duel-hold-attack') {
      this.heldAttack = !this.heldAttack;
      return this.heldAttack ? 'Attack input held; ordinary target and cooldown gates remain active' : 'Held attack released; accepted Actions continue';
    }
    if (kind === 'duel-target-near' || kind === 'duel-target-far' || kind === 'duel-target-side') {
      const offset = sourceToSimulation({ x: kind === 'duel-target-side' ? 0 : kind === 'duel-target-near' ? 1.5 : 12, z: kind === 'duel-target-side' ? 12 : 0 });
      const zero = sourceToSimulation({ x: 0, z: 0 });
      this.target.pos = { x: this.player.pos.x + offset.x - zero.x, y: this.player.pos.y + offset.y - zero.y };
      return kind === 'duel-target-near' ? 'Target placed at 1.5 metres' : kind === 'duel-target-far' ? 'Target placed at 12 metres ahead' : 'Target placed 12 metres to the side';
    }
    if (kind === 'duel-low-health') {
      if (this.target.dead) return 'Target is dead; step through respawn or reset';
      this.target.hp = 1; return 'Target prepared with 1 HP; the next real damage packet can kill';
    }
    if (kind === 'duel-player-die' || kind === 'duel-target-die') {
      const victim = kind === 'duel-player-die' ? this.player : this.target;
      if(victim===this.target&&victim.kind!=='hero')return 'Nonhero targets do not use hero respawn; reset the scenario to restore them';
      if (victim.dead) return 'Already dead; step through respawn or reset';
      this.heldAttack = this.enemyAttackPending = false;
      (this.game as unknown as PreparedGame).killUnit(victim === this.player ? this.target : this.player, victim);
      return 'Prepared death through Game; the current respawn path stays active';
    }
    if (kind === 'duel-enemy-attack') {
      if(this.target.kind==='tower')return 'Choose a hero, lane or jungle target for a prepared opponent attack';
      if (this.player.dead || this.target.dead) return 'Both combatants must be alive to request an opponent attack';
      this.enemyAttackPending = true; return 'One opponent attack queued for its next Actor pass';
    }
    if (this.pending.length >= BROWSER_PLAYER_INPUT_CAPACITY) return 'Input queue full; step a frame before adding commands';
    this.prepareInput();
    let command: PlayerInputCommand | undefined;
    if (kind === 'duel-attack') command = { kind: 'attack', targetMode: 'all' };
    else if (kind === 'duel-s1' || kind === 'duel-s2' || kind === 'duel-r') {
      command = this.game.captureSkillInput(kind === 'duel-s1' ? 0 : kind === 'duel-s2' ? 1 : 2);
    } else command = this.game.captureUtilityInput(kind === 'duel-recall' ? 'recall' : kind === 'duel-recovery' ? 'recovery' : 'flash');
    if (!command) return 'Input could not be captured';
    this.pending.push(command);
    return 'Input queued in order for the next logical frame';
  }

  private equipmentReport(unit:Unit){
    const arcaneBoots=this.game.equipmentArcaneBootsState(unit.id),resistanceBoots=this.game.equipmentResistanceState(unit.id),fortitudeBoots=this.game.equipmentFortitudeState(unit.id),eternityBlade=this.game.equipmentEternityState(unit.id),savantWrath=this.game.equipmentSavantState(unit.id),doomsday=this.game.equipmentDoomsdayState(unit.id),sparkforged=this.game.equipmentSparkforgedState(unit.id);
    return{inventory:[...unit.inventory],instances:unit.inventoryInstances.map(instance=>({...instance})),gold:unit.gold,
      ...(arcaneBoots?{arcaneBoots}:{}),...(resistanceBoots?{resistanceBoots}:{}),...(fortitudeBoots?{fortitudeBoots}:{}),...(eternityBlade?{eternityBlade}:{}),...(savantWrath?{savantWrath}:{}),...(doomsday?{doomsday}:{}),...(sparkforged?{sparkforged}:{}),...(this.resistanceTouched?{control:this.game.equipmentControlState(unit.id)}:{}),maximumHealth:unit.maxHp,maximumMana:unit.maxMana,attack:unit.attack,power:unit.power,physicalDefense:unit.armor,magicDefense:unit.magicArmor,
      attackSpeedRaw:unit.itemAttackSpeedRaw,cooldownReduction:unit.haste,
      recovery:this.game.equipmentRecoveryState(unit.id),penetration:this.game.equipmentPenetrationState(unit.id),healing:this.game.equipmentHealingState(unit.id)};
  }

  report(diagnostics?:Pick<ReturnType<Game['renderState']>,'criticalHits'|'physicalLifesteal'|'magicalLifesteal'>) {
    const combat=this.equipmentTouched?(diagnostics??this.game.renderState()):undefined;
    const actor = (u: Unit) => ({ id: u.id, hero: u.heroId, health: u.hp, maximumHealth: u.maxHp, mana: u.mana, maximumMana: u.maxMana,
      dead: u.dead, respawnSeconds: u.respawn, gold: u.gold, level: u.level, xp: u.xp, kills: u.kills, deaths: u.deaths,
      skillRanks: [...u.skillRanks], cooldowns: [...u.cooldowns], animation: u.animationName });
    const penetration=this.penetrationTouched?this.game.equipmentPenetrationState(this.player.id):undefined;
    const armor=penetration?nativeArmorStage({amount:0,defense:Math.trunc(this.target.magicArmor),targetLevel:this.target.level,
      flatPenetration:penetration.magicalFlat,percentPenetrationBasisPoints:penetration.magicalPercent,damageType:NATIVE_DAMAGE_TYPE.magical}):undefined;
    return { player: actor(this.player), target: actor(this.target), heldAttack: this.heldAttack, enemyAttackPending: this.enemyAttackPending,
      pending: this.pending.slice(), lastBatch: this.lastBatch.slice(), lastSkillResults: this.lastSkillResults.map(r => ({ ...r })),
      ...(this.targetKind==='hero'?{}:{targetKind:this.targetKind,targetName:this.target.name}),
      ...(this.nearbyMinions?{nearbyMinions:this.nearbyMinions.map(u=>({id:u.id,team:u.team,health:u.hp,maximumHealth:u.maxHp,dead:u.dead}))}:{}),
      ...(this.equipmentTouched?{equipment:{inventory:[...this.player.inventory],critical:combat!.criticalHits,...(this.lifestealTouched?{lifesteal:combat!.physicalLifesteal}:{}),...(this.magicalLifestealTouched?{magicalLifesteal:combat!.magicalLifesteal}:{})}}:{}),
      ...(this.opponentEquipmentTouched?{opponentEquipment:{inventory:[...this.target.inventory],...this.game.equipmentRecoveryState(this.target.id)!},
        playerEquipmentRecovery:this.game.equipmentRecoveryState(this.player.id)!}:{}),
      ...(this.healingReductionTouched?{healingReduction:{inventory:[...this.player.inventory],player:this.game.equipmentHealingState(this.player.id),target:this.game.equipmentHealingState(this.target.id)}}:{}),
      ...(penetration?{penetration:{inventory:[...this.player.inventory],...penetration,targetMagicDefense:this.target.magicArmor,effectiveMagicDefense:armor!.effectiveDefense,reductionBasisPoints:armor!.reductionBasisPoints}}:{}),
      ...(this.catalogEquipmentTouched?{catalogEquipment:{player:this.equipmentReport(this.player),opponent:this.target.kind==='hero'?this.equipmentReport(this.target):null}}:{}),
      heroIncomePolicy: 'current Game practice rewards' as const };
  }
}
