import {effectPool} from './effect-pool.js'
import * as T from './lib/three.module.min.js'

export function targetStyle(u){
  if(u.hero)return 'Character'
  if(u.kind==='tower')return 'Tower'
  if(u.kind==='base')return 'ShuiJing'
  if(u.kind==='minion')return 'Minion'
  return u.boss?'Boss':u.wild?'Orchin':'Buff'
}

// A tap can start and release between two rendered frames. Keep the attack
// target marked through windup unless a new order or lock replaces it.
export function targetMarker(game,lock){
  const {player,input,time}=game
  if(!player.hp||game.winner!=null)return
  const aiming=input.precision&&!input.precision.pending
  const strike=player.lastStrike
  const recent=strike&&strike.until>time&&strike.life===strike.target.life?strike.target:null
  const target=aiming?input.precision.target:
    lock||input.order?.target||input.focus||recent||input.hover
  if(!target?.hp||target.returning||target.team===player.team)return
  return {target,mode:aiming||lock?'precise':'normal',style:targetStyle(target)}
}

export async function targetRings(scene){
  const loader=new T.TextureLoader()
  const [{mesh,styles},normal,precise]=await Promise.all([
    fetch('assets/target-rings.json').then(r=>r.json()),
    loader.loadAsync('assets/target-normal.png'),
    loader.loadAsync('assets/target-precise.png')
  ])
  const pools={normal:effectPool(scene,mesh,normal),precise:effectPool(scene,mesh,precise)}
  return (marker,hidden,visible)=>{
    if(marker&&!hidden.has(marker.target)&&visible(marker.target)){
      const {mode,style,target}=marker
      const {scale,tint,multiplier}=styles[style][mode]
      const ring=pools[mode].take(Math.min(1,tint[3]*multiplier))
      ring.name='Target '+mode+' '+style
      ring.position.set(target.x,.14,target.y)
      ring.rotation.x=-Math.PI/2
      // The source plane spans half a unit. Convert to battlefield scale.
      ring.scale.fromArray(scale).multiplyScalar(2)
      ring.material.color.fromArray(tint).convertSRGBToLinear().multiplyScalar(multiplier)
    }
    pools.normal.finish()
    pools.precise.finish()
  }
}
