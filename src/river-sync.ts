import type {Game} from './game';
import type {Point,Team} from './types';
import type {PickId} from './river-roster';

type Status = {
  id:number; heroId:PickId; hp:number; maxHp:number; level:number; respawn:number;
  items:number; skills:number[]; cooldowns:number[]; destination?:Point;
};

// Send one presentation snapshot per side. A seat can never request an
// arbitrary actor or an unrestricted Game inspection snapshot.
export function teamFrame(game:Game,team:Team){
  const seats=[...game.watch!.seats].filter(([,s])=>s.team===team);
  if(!seats.length)return;
  const scene=game.sceneState(team);
  const players:Record<number,Status>={};
  for(const [slot,seat] of seats){
    const u=scene.units.find(u=>u.id===seat.id);
    if(!u?.heroId)continue;
    players[slot]={id:u.id,heroId:u.oriel?'oriel':u.heroId,hp:u.hp,maxHp:u.maxHp,level:u.level,respawn:u.respawn,
      items:u.inventory.length,skills:u.skillRanks,cooldowns:u.cooldowns,destination:seat.target};
  }
  const units=scene.units.map(u=>({
    id:u.id,kind:u.kind,team:u.team,pos:u.pos,hp:u.hp,maxHp:u.maxHp,dead:u.dead,heading:u.heading,
    nativeTemplate:u.nativeTemplate,nativeUnitKey:u.nativeUnitKey,nativeJungleKey:u.nativeJungleKey,
    nativeElevation:u.nativeElevation,nativeConfigId:u.nativeConfigId,heroId:u.heroId,oriel:u.oriel,
    animationName:u.animationName,stun:u.stun,channel:u.channel,animationSequence:u.animationSequence,presentationMoving:u.presentationMoving,
    basicAnimation:u.basicAnimation,
    ...(u.heroId?{level:u.level,mana:u.mana,maxMana:u.maxMana,shield:u.shield}:{}),
  }));
  const hud=game.snapshot();
  return {
    team,players,map:{world:scene.world,units,watch:scene.watch!},
    projectiles:scene.projectiles.slice(0,100).map(({pos,color,elevation})=>({pos,color,elevation})),
    areas:scene.areas.slice(0,50).map(({pos,radius,color,kind,source,angle,delay,duration})=>({pos,radius,color,kind,source,angle,delay,duration})),
    seconds:scene.time,paused:game.isPaused,winner:hud.result,score:[hud.blueKills,hud.redKills],
  };
}

export type TeamFrame=NonNullable<ReturnType<typeof teamFrame>>;
export function localFrame(snapshot:TeamFrame,slot:number){
  const seat=snapshot.players[slot];
  if(!seat)return;
  const units=snapshot.map.units.map(u=>({...u,player:u.id===seat.id}));
  const player=units.find(u=>u.player);
  if(!player || player.team!==snapshot.team)return;
  const watch={...snapshot.map.watch,guestId:seat.id,guestTarget:seat.destination};
  return {...snapshot,...seat,map:{...snapshot.map,units,player,watch}};
}
export type LocalFrame=NonNullable<ReturnType<typeof localFrame>>;
