import {getHero,HEROES,type HeroId} from './heroes';
import type {Lane} from './types';

// Keep the source-backed stat tables and kit IDs separate from the original
// support. Oriel uses the mage's growth, movement and ordinary attack profile.
export type PickId = HeroId | 'oriel';
export const oriel = {
  id:'oriel' as const, name:'Oriel', chineseName:'星灯', title:'River · Support', role:'Support', lane:'River',
  health:getHero('angela').health,mana:getHero('angela').mana,
  color:'#53f4de', portrait:'/assets/heroes/oriel.svg', splash:'/assets/heroes/oriel-sky.svg',
  passive:{name:'Far sight',description:'Your lantern gives allies 30% more vision around you.',icon:'/assets/heroes/oriel-sight.svg'},
  skills:[
    {name:'Gleam',description:'Burst a ring of light at the aimed spot, dealing magic damage.',range:212,radius:74,cooldown:5,mana:35,icon:'/assets/heroes/oriel-gleam.svg'},
    {name:'Haven',description:'Heal yourself and nearby allied heroes in a single pulse.',range:0,radius:148,cooldown:12,mana:65,icon:'/assets/heroes/oriel-haven.svg'},
    {name:'Daybreak',description:'Place a beacon for 6s. It reveals mist and deals three pulses of magic damage.',range:250,radius:124,cooldown:34,mana:95,icon:'/assets/heroes/oriel-daybreak.svg'},
  ],
};
export const pickHero=(id:PickId)=>id==='oriel'?oriel:getHero(id);
export const statId=(id:PickId):HeroId=>id==='oriel'?'angela':id;
export const riverRoster=[...HEROES,oriel];
export function riverDraft(pick:PickId) {
  const draft:{id:PickId;lane:Lane}[]=[
    {id:'arthur',lane:'top'}, {id:'angela',lane:'mid'}, {id:'hou-yi',lane:'bottom'},
    {id:'oriel',lane:'mid'}, {id:'arthur',lane:'bottom'}
  ];
  const chosen=draft.findIndex(p=>p.id===pick);
  if(chosen>0) [draft[0],draft[chosen]]=[draft[chosen],draft[0]];
  return draft;
}
