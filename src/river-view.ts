import {NativeBattlefield} from './native-battlefield';
import type {Game} from './game';
import type {Point} from './types';
import type {LocalFrame} from './river-sync';

type View=ReturnType<Game['sceneState']>;

// Presentation only. Interpolate continuous movement between packets, but
// forget lost vision immediately and snap to respawns and teleports.
export async function mountRiverView(surface:HTMLElement,move:(p:Point)=>void){
  const field=new NativeBattlefield();
  const overlay=document.createElement('canvas'),ctx=overlay.getContext('2d')!;
  surface.append(field.canvas,overlay);
  try{await field.load(()=>{});}
  catch(error){field.dispose();surface.replaceChildren();throw error;}
  let frame:LocalFrame|undefined,view:View|undefined,stamp=0,raf=0,last=0;
  const previous=new Map<number,Point>();
  const resize=()=>{
    if(!surface.clientWidth)return;
    overlay.width=surface.clientWidth;overlay.height=surface.clientHeight;
    field.resize(overlay.width,overlay.height);
    if(frame&&!raf)raf=requestAnimationFrame(render);
  };
  const observer=new ResizeObserver(resize);observer.observe(surface);
  function render(now:number){
    raf=0;
    if(!surface.clientWidth||!frame)return;
    const t=Math.max(0,Math.min(1,(now-stamp)/125));
    const units=frame.map.units.map(u=>{
      const from=previous.get(u.id),to=u.pos;
      const pos=from&&!u.dead&&Math.hypot(from.x-to.x,from.y-to.y)<90?
        {x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t}:to;
      return {...u,pos,inventory:[]};
    });
    const player=units.find(u=>u.player)!;
    // This boundary rebuilds the renderer's read-only subset of a scene.
    // No actor AI, item instances or combat state machines travel on the wire.
    view={units,player,camera:player.pos,time:frame.seconds,world:frame.map.world,
      watch:frame.map.watch,projectiles:frame.projectiles,areas:frame.areas,
      floaters:[],preview:null,recall:0} as unknown as View;
    field.render(ctx,view,Math.min(.1,(now-last)/1000));
    last=now;
    if(!frame.paused&&!frame.winner&&t<1)raf=requestAnimationFrame(render);
  }
  function point(x:number,y:number){
    if(!view)return;
    const r=overlay.getBoundingClientRect();
    const pos=field.screenToWorld({x:x-r.left,y:y-r.top},view);
    if(pos)return {x:Math.max(0,Math.min(view.world.width,pos.x)),y:Math.max(0,Math.min(view.world.height,pos.y))};
  }
  overlay.onclick=e=>{const p=point(e.clientX,e.clientY);if(p)move(p);};
  return {
    point,
    update(next:LocalFrame){
      if(frame!==next){
        previous.clear();
        if(view && !next.paused && !next.winner)for(const u of view.units)previous.set(u.id,u.pos);
        stamp=performance.now();frame=next;
      }
      if(!raf)raf=requestAnimationFrame(render);
    },
    dispose(){cancelAnimationFrame(raf);observer.disconnect();field.dispose();surface.replaceChildren();},
  };
}
