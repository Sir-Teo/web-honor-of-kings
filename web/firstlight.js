import {sameUnit} from './unit.js'
import {armorActions} from './assets/armor-actions.js'
import {advanceTime} from './match-clock.js'
import {dist} from './kits.js'

const {radius,duration,burst,cooldown,base}=armorActions.firstlight
export const firstlightRadius=radius/1000
export const firstlightDuration=duration/1000
export const firstlightBurst=burst/1000

export function firstlightAlly(g,wearer,origin=wearer){
  let chosen,health=Infinity,distance=Infinity
  for(const a of g.heroes){
    // Tap, Daybreak and extra bolt forecasts inherit from the live unit.
    if(!a.hp||a.team!==wearer.team||sameUnit(a,wearer))continue
    const d=dist(a,origin),fraction=a.hp/a.max
    if(d<=firstlightRadius&&(fraction<health||fraction===health&&d<distance)){
      chosen=a
      health=fraction
      distance=d
    }
  }
  return chosen
}

export function firstlightShield(u,shared){
  const amount=shared?base[0]:base[1]
  return amount*(1+(u.level-1)/14)+.04*u.max*(amount/base[0])
}

export function firstlight(g,u){
  const t=g.time,ally=firstlightAlly(g,u),shield=firstlightShield(u,ally)
  for(const a of ally?[u,ally]:[u]){
    if(a.lightUntil>t&&a.lightShield>shield)continue
    a.lightShield=shield
    a.lightUntil=advanceTime(t,firstlightDuration)
    a.lightSource=u
  }
  u.lightReady=advanceTime(t,cooldown[u.hero.ranged?1:0]/1000)
}
