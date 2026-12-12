import { SIMULATION_CRYSTALS, SIMULATION_WORLD, sourceToSimulation } from './native-layout';
import { NATIVE_WAVE_PROFILE } from './native-wave-profile';
import type { Lane, Point, Team, UnitKind } from './types';

export const lanes = ['top', 'mid', 'bottom'] as const;
export type LaneCall = { lane: Lane; intent: 'push' | 'defend' };
export type Assignment = LaneCall & { allies: number[] };
interface Actor {
  id: number;
  kind: UnitKind;
  team: Team | 'neutral';
  pos: Point;
  player?: boolean;
  lane?: Lane;
  dead: boolean;
  towerOrder: number;
}

// Practice strategy in simulation coordinates. The square playfield is stretched
// into a 3:2 rectangle, so compare distances in units of map height.
const aspect = SIMULATION_WORLD.height / SIMULATION_WORLD.width;
function gapSquared(a: Point, b: Point) {
  return ((a.x - b.x) * aspect) ** 2 + (a.y - b.y) ** 2;
}
function routes(team: Team) {
  const end = SIMULATION_CRYSTALS[team === 'blue' ? 'red' : 'blue'];
  const path = (lane: Lane) => [...NATIVE_WAVE_PROFILE[team][lane].routePoints.map(sourceToSimulation), end];
  return { top: path('top'), mid: path('mid'), bottom: path('bottom') };
}
export const laneRoutes = { blue: routes('blue'), red: routes('red') };

// Rejoin the closest segment after fighting or changing lanes. Looking slightly
// ahead along the route prevents oscillation at corners, even on short segments.
function project(pos: Point, path: Point[]) {
  let best = Infinity, segment = 0, fraction = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i], b = path[i + 1], dx = b.x - a.x, dy = b.y - a.y;
    const dot = (pos.x - a.x) * dx * aspect ** 2 + (pos.y - a.y) * dy;
    const t = Math.max(0, Math.min(1, dot / (gapSquared(a, b) || 1)));
    const distance = gapSquared(pos, { x: a.x + t * dx, y: a.y + t * dy });
    if (distance < best) { best = distance; segment = i; fraction = t; }
  }
  return { distance: best, segment, fraction };
}

export function closestLane(pos: Point): Lane {
  let best = Infinity, lane: Lane = 'mid';
  for (const name of lanes) {
    const { distance } = project(pos, laneRoutes.blue[name]);
    if (distance < best) { best = distance; lane = name; }
  }
  return lane;
}

export function advanceAlongLane(team: Team, lane: Lane, pos: Point): Point {
  const path = laneRoutes[team][lane];
  const { segment, fraction } = project(pos, path);
  let ahead = 62;
  for (let i = segment; i < path.length - 1; i++) {
    const a = path[i], b = path[i + 1], length = Math.sqrt(gapSquared(a, b));
    const start = i === segment ? fraction : 0;
    if (length * (1 - start) > ahead) {
      const t = start + ahead / length;
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
    }
    ahead -= length * (1 - start);
  }
  return path[path.length - 1];
}

export function frontStructure<T extends Actor>(actors: readonly T[], team: Team, lane: Lane) {
  let front: T | undefined;
  for (const unit of actors) {
    if (unit.dead || unit.team !== team) continue;
    if (unit.kind === 'base') front ??= unit;
    if (unit.kind === 'tower' && unit.lane === lane &&
        (!front || front.kind === 'base' || unit.towerOrder > front.towerOrder)) front = unit;
  }
  return front;
}

export function assignAllies(actors: readonly Actor[], call: LaneCall): Assignment | null {
  const target = frontStructure(actors, call.intent === 'push' ? 'red' : 'blue', call.lane);
  if (!target) return null;
  const allies = actors.filter(u => u.kind === 'hero' && u.team === 'blue' && !u.player)
    .sort((a,b) => Number(a.dead) - Number(b.dead) ||
      gapSquared(a.pos, target.pos) - gapSquared(b.pos, target.pos) || a.id - b.id)
    .slice(0, 2).map(u => u.id);
  return allies.length ? { ...call, allies } : null;
}
