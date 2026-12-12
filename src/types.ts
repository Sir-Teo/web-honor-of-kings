import type { HeroId } from './heroes';

export type Team = 'blue' | 'red';
export type UnitKind = 'hero' | 'minion' | 'tower' | 'base' | 'monster';
export type Lane = 'top' | 'mid' | 'bottom';

export interface Point { x: number; y: number }
export interface InputState {
  move: Point;
  aim: Point;
  pointerWorld: Point;
  attack: boolean;
  targetMode?: 'all' | 'minion' | 'structure';
}
export interface HeroScore {
  oriel?:boolean;
  id: number;
  heroId: HeroId;
  name: string;
  team: Team;
  player: boolean;
  level: number;
  kills: number;
  deaths: number;
  gold: number;
  alive: boolean;
  inventory: string[];
}
export interface Snapshot {
  heroId: HeroId;
  time: number;
  blueKills: number;
  redKills: number;
  playerLevel: number;
  playerHealth: number;
  playerMaxHealth: number;
  playerMana: number;
  playerMaxMana: number;
  playerXp: number;
  playerXpNext: number;
  playerAlive: boolean;
  respawn: number;
  cooldowns: number[];
  shield: number;
  result: Team | null;
  fps: number;
  gold: number;
  inventory: string[];
  skillRanks: number[];
  skillPoints: number;
  recall: number;
  recallDuration: number;
  recoveryCooldown: number;
  flashCooldown: number;
  nextWave: number;
  blueTowers: number;
  redTowers: number;
  scores: HeroScore[];
}
