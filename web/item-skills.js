// Shop, loadouts and the HUD need the same slot and cooldown metadata.
const moon={name:'Moonguard',ready:'moonReady',text:'Immune and unable to act for 1.5s'}
const sky={name:'Dispel',ready:'skyReady',text:'Reduce incoming damage for 3s'}
const bow={name:'Daybreak',ready:'bowReady',text:'Increase speed and ranged attack reach for 5s'}
const blood={name:'Blood Fury',ready:'bloodReady',text:'Convert health to a shield over 4s'}
const ice={name:'Impact',ready:'impactReady',text:'Slow now and freeze nearby enemies after 0.75s'}
const spikes={name:'Countersiege',ready:'counterReady',text:'Reflect part of incoming damage for 3s'}
const dart={name:'Traceless',ready:'traceReady',text:'Enter stealth, move faster and recover HP'}
export const actives={1327:spikes,1161:dart,1328:blood,1350:blood,1341:ice,1351:ice,1239:moon,1242:moon,11311:sky,1157:sky,1141:bow,1156:bow}

export function selectActive(u,id){
  if(!actives[id]||!(u.magicItems?.has(id)||u.weapons?.has(id)||u.defenseItems?.has(id)))return false
  u.activeItem=id
  return true
}

export {moon,sky,blood,ice,spikes,dart}
