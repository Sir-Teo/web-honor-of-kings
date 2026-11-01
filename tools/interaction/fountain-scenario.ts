import {Game} from '../../src/game';
import type {HeroId} from '../../src/heroes';
import {NATIVE_FOUNTAIN_PROFILE} from '../../src/native-fountain-profile';
import {sourceToSimulation} from '../../src/native-layout';

export type FountainCommand = 'enter-fountain' | 'leave-fountain' | 'drain-resources';
type ViewUnit = ReturnType<Game['sceneState']>['units'][number];
type Unit = {-readonly [K in keyof ViewUnit]: ViewUnit[K]};
type PreparedGame = {
  player: Unit; units: Unit[]; updatePlayer: () => void; updateBot: () => void;
  advanceHeroRegeneration: () => void; advanceManaRegeneration: () => void;
  deliverArthurPassive: () => void; advanceArthurPassiveActions: () => void;
  waveScheduler: {update: () => never[]; nextBatchSeconds: number}; jungleCamps: {advanceTo: () => never[]};
};
/** The real World fountain path with stationary player and isolated recovery. */
export class FountainScenario {
  readonly game: Game;
  readonly region = (() => {
    const c = NATIVE_FOUNTAIN_PROFILE.areas[0].centerRaw, radius = NATIVE_FOUNTAIN_PROFILE.radiusRaw / 1000;
    const center = sourceToSimulation({x: c.x / 1000, z: c.z / 1000});
    return {center, radiusX: Math.abs(sourceToSimulation({x: c.x / 1000 + radius, z: c.z / 1000}).x - center.x),
      radiusY: Math.abs(sourceToSimulation({x: c.x / 1000, z: c.z / 1000 + radius}).y - center.y)};
  })();
  private readonly player: Unit;
  private inside = true;
  constructor(hero: HeroId) {
    this.game = new Game(hero);
    const f = this.game as unknown as PreparedGame;
    this.player = f.player; f.units = [this.player];
    f.updatePlayer = f.updateBot = f.advanceHeroRegeneration = f.advanceManaRegeneration = f.deliverArthurPassive = f.advanceArthurPassiveActions = () => {};
    f.waveScheduler = {update: () => [], nextBatchSeconds: Infinity}; f.jungleCamps.advanceTo = () => [];
    this.command('enter-fountain'); this.command('drain-resources');
  }
  prepareInput() {this.game.setInput({move: {x: 0, y: 0}, aim: {x: 1, y: 0}, pointerWorld: {...this.player.pos}, attack: false});}
  command(command: FountainCommand) {
    const p = this.player;
    if (command === 'drain-resources') {p.hp = 100; p.mana = 0; return 'Health set to100; mana emptied';}
    this.inside = command === 'enter-fountain';
    const c = NATIVE_FOUNTAIN_PROFILE.areas[0].centerRaw;
    p.pos = sourceToSimulation({x: (c.x + (this.inside ? 0 : 7000)) / 1000, z: c.z / 1000});
    return this.inside ? 'Entered blue fountain' : 'Left blue fountain';
  }
  report(state = this.game.renderState()) {
    const p = this.player;
    return {inside: this.inside, health: p.hp, maximumHealth: p.maxHp, mana: p.mana, maximumMana: p.maxMana, ...state.fountain};
  }
}
