import {Game} from '../../src/game';
import {ANGELA_S2_CONTROL_PROFILE} from '../../src/browser-angela-s2-control';
import {sourceToSimulation} from '../../src/native-layout';

type ViewUnit = ReturnType<Game['sceneState']>['units'][number];
type Unit = {-readonly [K in keyof ViewUnit]: ViewUnit[K]};
type PreparedGame = {
  player: Unit; units: Unit[]; camera: {x: number; y: number}; areas: {nativePool?: unknown; nativeAfterglow?: unknown}[];
  createUnit(kind: 'hero', team: 'red', pos: {x: number; y: number}, options: Partial<Unit>): Unit;
  castSkillFor(unit: Unit, index: number, target: {x: number; y: number}): boolean;
  requestSkillFor(unit: Unit,index: number,target: {x: number;y: number}): 'cast'|'buffered'|'rejected';
  requestMoveFor(unit:Unit,target:{x:number;y:number},deltaMs:number):boolean;
  basicAttack(unit:Unit,target:Unit):void;
  canRequestBasicAttack(unit:Unit):boolean;
  moveSpeed(unit: Unit): number;
  updateBot: (unit:Unit,dt:number,deltaMs:number) => void; advanceHeroRegeneration: () => void; advanceManaRegeneration: () => void;
  deliverArthurPassive: () => void; waveScheduler: {update: () => never[]; nextBatchSeconds: number};
  jungleCamps: {advanceTo: () => never[]}; playerNavigation: {reset: () => void};
};
export type SlowScenarioCommand = 'hold-caster-move' | 'release-caster-move' | 'buffer-basic' | 'buffer-s1' | 'buffer-s2' | 'buffer-r' | 'cast-s1' | 'cast-s2' | 'remove-pool';

/** Controlled development scene: real NPC casts and paired Game phases,
 * optional held caster movement, no AI/waves/regeneration, and speed3600. */
class Slot2SlowScenario {
  readonly game = new Game('arthur');
  private readonly prepared = this.game as unknown as PreparedGame;
  private readonly target = this.prepared.player;
  private readonly caster: Unit;
  private moveHeld=false;
  private moveUsed=false;
  get movementInput(){return this.moveUsed?{held:this.moveHeld,position:{...this.caster.pos}}:undefined;}
  constructor(readonly rank: number, readonly casterHero: 'angela' | 'hou-yi') {
    if (!Number.isInteger(rank) || rank < 1 || rank > 6) throw new RangeError('Configured S2 rank1..6 required');
    const f = this.prepared;
    this.target.pos = sourceToSimulation({x: -20, z: -20});
    this.target.speed = 3600; this.target.hp = this.target.maxHp = 50000; this.target.magicArmor = 0;
    f.units = [this.target]; f.camera = {...this.target.pos}; f.playerNavigation.reset();
    this.caster = f.createUnit('hero', 'red', sourceToSimulation({x: -23, z: -20}), {
      heroId: casterHero, hp: 50000, maxHp: 50000, mana: 10000, maxMana: 10000, level: 15,
      skillRanks: [1, rank, 1], speed: 3600,
    });
    f.updateBot = (unit,_dt,deltaMs) => {
      if(unit===this.caster&&this.moveHeld&&!unit.dead&&unit.root<=0&&unit.stun<=0&&unit.channel<=0)
        f.requestMoveFor(unit,{x:unit.pos.x+500,y:unit.pos.y},deltaMs);
    };
    f.advanceHeroRegeneration = () => {}; f.advanceManaRegeneration = () => {}; f.deliverArthurPassive = () => {};
    f.waveScheduler = {update: () => [], nextBatchSeconds: Infinity}; f.jungleCamps.advanceTo = () => [];
    this.prepareInput();
  }
  prepareInput() {
    this.game.setInput({move: {x: 0, y: 0}, aim: {x: 1, y: 0}, pointerWorld: {...this.caster.pos}, attack: false});
  }
  command(command: SlowScenarioCommand) {
    if(command==='buffer-basic'){
      if(this.casterHero!=='angela')throw new Error('Buffered attack command requires Angela');
      if(this.caster.dead||this.target.dead)return 'Basic input has no living target';
      if(!this.prepared.canRequestBasicAttack(this.caster))return 'Basic input not accepted';
      this.prepared.basicAttack(this.caster,this.target);return 'Basic input requested';
    }
    if(command==='hold-caster-move'||command==='release-caster-move'){
      if(this.casterHero!=='angela')throw new Error('Caster movement commands require Angela');
      this.moveHeld=command==='hold-caster-move';this.moveUsed=true;
      return this.moveHeld?'Caster movement held':'Caster movement released';
    }
    if(command==='buffer-s1'||command==='buffer-s2'||command==='buffer-r'){
      if(this.casterHero!=='angela')throw new Error('Buffered commands require Angela');
      const index=command==='buffer-s1'?0:command==='buffer-s2'?1:2;
      const result=this.prepared.requestSkillFor(this.caster,index,{...this.target.pos});
      return `${index===2?'R':'S'+(index+1)} ${result==='cast'?'accepted':result}`;
    }
    if (command === 'cast-s1') {
      if(this.casterHero!=='angela')throw new Error('S1 command requires Angela');
      return this.prepared.castSkillFor(this.caster,0,{...this.target.pos})?'S1 accepted (rank1)':'S1 not accepted';
    }
    if (command === 'cast-s2') return this.prepared.castSkillFor(this.caster, 1, {...this.target.pos}) ? 'S2 accepted' : 'S2 not accepted';
    this.prepared.areas = this.prepared.areas.filter(area => this.casterHero === 'angela' ? !area.nativePool : !area.nativeAfterglow);
    return 'Active area removed';
  }
  report(state = this.game.renderState()) {
    const family = this.casterHero === 'angela' ? state.angelaSlow : state.afterglowSlow;
    const slow = family.targets.find(row => row.target === this.target.id);
    const control = state.angelaControl.targets.find(row => row.target === this.target.id);
    return {rank: this.rank, movementRaw: this.prepared.moveSpeed(this.target), baselineMovementRaw: 3600,
      slowPercent: -(slow?.percent64 ?? 0) / 100, activeAreas: state.areas.filter(area => this.casterHero === 'angela' ? area.nativePool : area.nativeAfterglow).length,
      control: {active: (control?.contributions ?? 0) > 0,
        remainingActionMs: Math.max(0, ...(control?.effects.filter(effect => effect.entered).map(effect => ANGELA_S2_CONTROL_PROFILE.durationMs - effect.currentMs) ?? [])),
        effects: control?.effects ?? []},
      effects: slow?.effects ?? [], auxiliaryAdds: family.auxiliaryAdds, auxiliaryRemoves: family.auxiliaryRemoves};
  }
}

export class AngelaS2SlowScenario extends Slot2SlowScenario {
  constructor(rank: number) {super(rank, 'angela');}
}
export class HouYiS2SlowScenario extends Slot2SlowScenario {
  constructor(rank: number) {super(rank, 'hou-yi');}
}
