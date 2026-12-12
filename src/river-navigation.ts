import {BrowserPlayerNavigation} from './browser-player-navigation';
import {nativeFlatNavPointNode} from './native-flat-navigation-resolver';
import {NATIVE_PREPARED_PATH_MESH as mesh} from './native-navigation-path-mesh-profile';
import {nativePreparedSameMeshPath} from './native-navigation-path-search';
import type {NativeRawInt3} from './native-navigation-wall-kernels';

const gap = (a: NativeRawInt3, b: NativeRawInt3) => Math.hypot(a[0]-b[0], a[2]-b[2]);

// Tower centers and taps in terrain can lie outside walkable triangles.
// Probe outwards from the goal, preferring its near side for siege approaches.
function walkableGoal(from: NativeRawInt3, goal: NativeRawInt3) {
  if (nativeFlatNavPointNode(mesh,goal) !== null) return goal;
  const angle = Math.atan2(from[2]-goal[2],from[0]-goal[0]);
  for (const r of [750,1600,2600,4200,6500,9000]) {
    for (let i=0;i<12;i++) {
      const a = angle + Math.PI*i/6;
      const p: NativeRawInt3 = [goal[0]+Math.round(Math.cos(a)*r),0,goal[2]+Math.round(Math.sin(a)*r)];
      if (nativeFlatNavPointNode(mesh,p) !== null) return p;
    }
  }
}

export class RiverNavigation {
  readonly collision = new BrowserPlayerNavigation();
  private goal?: NativeRawInt3;
  private previous?: NativeRawInt3;
  private path: readonly NativeRawInt3[] = [];
  private index = 0;
  private retry = 0;
  private contacts = 0;
  searches = 0;

  steer(from: NativeRawInt3, target: NativeRawInt3, now: number) {
    const displaced = this.previous && gap(this.previous,from)>3000;
    this.previous = from;
    if (this.collision.lastResult?.contacted) this.contacts++; else this.contacts=0;
    if (displaced || !this.goal || gap(this.goal,target)>3500 || (this.contacts>3 && now>=this.retry)) {
      this.collision.reset();
      this.goal = target;
      this.retry = now+800;
      this.index = 1;
      this.path = [];
      this.contacts = 0;
      const end = walkableGoal(from,target);
      if (end && gap(from,end)>900) {
        this.searches++;
        const route = nativePreparedSameMeshPath(mesh,from,end);
        if (route.status==='resolved') this.path = route.pointsRawInt3;
      }
    }
    while (this.index < this.path.length-1 && gap(from,this.path[this.index])<370) this.index++;
    // The last leg tracks moving actors. Collision is still resolved on every step.
    if (this.index < this.path.length-1) return this.path[this.index];
    return this.path.length && gap(this.goal,target)<300 ? this.path[this.path.length-1] : target;
  }
}
