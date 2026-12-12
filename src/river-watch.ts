import { sourceToSimulation } from './native-layout';
import type { Lane, Point, Team, UnitKind } from './types';
import type { HeroId } from './heroes';

export interface WatchUnit {
  id:number; kind:UnitKind; team:Team|'neutral'; dead:boolean; pos:Point;
  heroId?:HeroId; player?:boolean; inventory:string[]; hp:number; maxHp:number; gold:number;
  lane?:Lane; oriel?:boolean;
}

export const riverSites = [
  {name:'North ford', pos:sourceToSimulation({x:-15,z:15})},
  {name:'South ford', pos:sourceToSimulation({x:15,z:-15})},
  {name:'Crossing', pos:sourceToSimulation({x:0,z:0})},
];
export const riverRadius = 79;
export const mistPockets = [-7,7].map(x=>sourceToSimulation({x,z:-x}));
export const mistRadius = 50;
const builds: Record<HeroId,string[]> = {
  arthur:['1421','1137','1331','1335','1333','1138'],
  'hou-yi':['1425','1135','1126','1133','1155','1132'],
  angela:['1424','1233','1232','1231','1240','1238'],
};
export const watchGap = (a:Point,b:Point) => Math.hypot((a.x-b.x)*2/3,a.y-b.y);
export type Sight = {pos:Point; radius:number};
export type WatchState = ReturnType<RiverWatch['snapshot']>;

export interface Seat {
  id:number; team:Team; target?:Point; cast?:number; aim?:Point;
}
export interface LightField {
  team:Team; source:number; slot:number; pos:Point; radius:number; ms:number;
}

export class RiverWatch {
  private elapsed = 0;
  private siteIndex = 0;
  private meter = 0;
  private owner: Team | null = null;
  private contested = false;
  private starts = 30000;
  private finish = 80000;
  private nextShop = 1000;
  private revealed = new Map<number,number>();
  private visible = {blue:new Set<number>(),red:new Set<number>()};
  private sight: Record<Team,Sight[]> = {blue:[], red:[]};
  private rotating = new Set<number>();
  private concealed = false;
  private totals = {blue:0,red:0};
  readonly seats=new Map<number,Seat>();
  fields:LightField[]=[];
  get guestId(){return this.seats.get(1)?.id;}
  get guestTarget(){return this.seats.get(1)?.target;}
  seatFor(id:number){
    for(const seat of this.seats.values())if(seat.id===id)return seat;
  }
  get site() { return riverSites[this.siteIndex]; }
  get active() { return this.elapsed>=this.starts && !this.owner; }
  isRotating(id:number) { return this.active && this.rotating.has(id); }
  spotted(team:Team,id:number) { return this.visible[team].has(id); }
  expose(unit:WatchUnit) {
    if (unit.kind==='hero') {
      this.revealed.set(unit.id,this.elapsed+2200);
      this.visible.blue.add(unit.id); this.visible.red.add(unit.id);
    }
  }

  refreshSight(units:readonly WatchUnit[]) {
    for (const [id,end] of this.revealed) if (end<=this.elapsed) this.revealed.delete(id);
    for (const team of ['blue','red'] as const) {
      const sources: Sight[] = [];
      if (team===this.owner) sources.push({pos:this.site.pos,radius:410});
      for(const f of this.fields)if(f.team===team && f.slot===2)sources.push({pos:f.pos,radius:300});
      for (const u of units) if (u.team===team && !u.dead) {
        sources.push({pos:u.pos, radius:u.oriel?293:u.kind==='hero'?225:u.kind==='minion'?114:175});
      }
      this.sight[team]=sources;
      const seen=this.visible[team];seen.clear();
      for (const u of units) {
        const inMist=u.kind==='hero' && mistPockets.some(p=>watchGap(p,u.pos)<=mistRadius);
        if (u.team===team || u.kind==='tower' || u.kind==='base' || this.revealed.has(u.id) ||
          sources.some(s=>watchGap(s.pos,u.pos)<=(inMist && s.radius<300?60:s.radius))) seen.add(u.id);
        if (team==='red' && u.player) this.concealed=inMist && !seen.has(u.id) && !u.dead;
      }
    }
  }

  advance(ms:number, units:WatchUnit[], buy:(id:string,owner:number)=>boolean, assigned:readonly number[]) {
    this.elapsed+=ms;
    if (this.elapsed>=this.nextShop) {
      this.nextShop=this.elapsed+2000;
      for (const u of units) {
        if (!u.heroId || u.player || u.dead || u.inventory.length>=6) continue;
        const plan=builds[u.heroId];
        // A frontline facing an equipped caster buys spell defense early.
        if (u.heroId==='arthur' && u.inventory.length===2 && !u.inventory.includes('1335') &&
            units.some(enemy=>enemy.team!==u.team && enemy.heroId==='angela' && enemy.inventory.length>=2)) {
          buy('1335',u.id);continue;
        }
        const next=plan.find(id=>!u.inventory.includes(id));
        if (next) buy(next,u.id);
      }
    }
    if (this.elapsed>=this.finish) {
      this.starts=this.finish+20000;
      this.finish=this.starts+50000;
      this.siteIndex=(this.siteIndex+1)%riverSites.length;
      this.owner=null;this.meter=0;this.contested=false;this.rotating.clear();
    }
    let claimed:Team|null=null;
    if (this.active) {
      const captureMs=Math.min(ms,this.elapsed-this.starts);
      // Rotate a pair on each side. Player orders take priority, and the
      // remote player and low-health allies never count toward the pair.
      const inside={blue:false,red:false};
      this.rotating.clear();
      for (const team of ['blue','red'] as const) {
        const heroes=units.filter(u=>u.kind==='hero' && u.team===team && !u.dead);
        inside[team]=heroes.some(u=>watchGap(u.pos,this.site.pos)<=riverRadius);
        const pair=heroes.filter(u=>!u.player && !this.seatFor(u.id) && u.hp>u.maxHp*.35 && !assigned.includes(u.id))
          .sort((a,b)=>watchGap(a.pos,this.site.pos)-watchGap(b.pos,this.site.pos)||a.id-b.id);
        for (const u of pair.slice(0,2)) this.rotating.add(u.id);
      }
      this.contested=inside.blue && inside.red;
      if (!this.contested) {
        if (inside.blue || inside.red) this.meter+=inside.blue?captureMs:-captureMs;
        else this.meter-=Math.sign(this.meter)*Math.min(ms,Math.abs(this.meter));
      }
      if (Math.abs(this.meter)>=5000) {
        claimed=this.owner=this.meter>0?'blue':'red';
        this.totals[claimed]++;
        this.finish=this.elapsed+35000;
        for (const u of units) if (u.kind==='hero' && u.team===claimed) u.gold+=100;
      }
    }
    this.refreshSight(units);
    return claimed;
  }

  snapshot(team: Team='blue') {
    return { site:this.site, team, concealed:team==='blue' && this.concealed, active:this.active, owner:this.owner, contested:this.contested,
      seconds:Math.ceil(((this.elapsed<this.starts?this.starts:this.finish)-this.elapsed)/1000),
      progress:Math.min(100,Math.floor(Math.abs(this.meter)/50)),
      leading:this.meter===0?null:this.meter>0?'blue':'red', totals:{...this.totals},
      sight:this.sight[team], fields:this.fields.filter(f=>f.team===team||this.sight[team].some(s=>watchGap(s.pos,f.pos)<=s.radius)),
      guestId:team==='blue'?this.guestId:undefined, guestTarget:team==='blue'?this.guestTarget:undefined,
      humans:[...this.seats.values()].map(s=>s.id) };
  }
}
export function watchLabel(s:WatchState) {
  if (s.owner) return (s.owner===s.team?'Allied':'Enemy')+' vision · '+s.seconds+'s';
  if (!s.active) return 'Opens in '+s.seconds+'s';
  if (s.contested) return 'Contested · '+s.progress+'%';
  return s.leading ? (s.leading==='blue'?'Blue':'Red')+' · '+s.progress+'%' : 'Capture · '+s.seconds+'s';
}
