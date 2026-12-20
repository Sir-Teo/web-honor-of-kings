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
export function targetMarker(game,lock,impact){
  const {player,input,time}=game
  if(!player.hp||game.winner!=null)return
  if(input.movePreview){
    const {target}=input.movePreview
    if(target)return {target,mode:'precise',style:targetStyle(target)}
    return
  }
  const aiming=input.precision&&!input.precision.pending
  const strike=player.lastStrike
  const recent=strike&&strike.until>time&&strike.life===strike.target.life?strike.target:null
  const hover=input.attackMode==='hero'&&!input.hover?.hero?null:input.hover
  const target=aiming?input.precision.target:
    impact||lock||input.order?.target||input.focus||recent||hover
  if(!target?.hp||target.returning||target.team===player.team)return
  const marker={target,mode:aiming||impact||lock?'precise':'normal',style:targetStyle(target)}
  // Auxiliary attacks and attack-move can engage a different unit while
  // retaining the player's lock. A new lock supersedes a previous tap.
  if(lock&&!aiming&&!impact){
    const focus=input.focus||(recent&&strike.lock===input.lock?recent:null)
    if(focus&&focus!==lock&&game.canFocus(focus))
      marker.engagement={target:focus,mode:'normal',style:targetStyle(focus)}
  }
  return marker
}

export async function targetRings(scene,point=u=>u){
  const loader=new T.TextureLoader()
  const [{mesh,styles},normal,precise]=await Promise.all([
    fetch('assets/target-rings.json').then(r=>r.json()),
    loader.loadAsync('assets/target-normal.png'),
    loader.loadAsync('assets/target-precise.png')
  ])
  const pools={normal:effectPool(scene,mesh,normal),precise:effectPool(scene,mesh,precise)}
  function draw(marker,hidden,visible){
    if(marker&&!hidden.has(marker.target)&&visible(marker.target)){
      const {mode,style,target}=marker
      const {scale,tint,multiplier}=styles[style][mode]
      const ring=pools[mode].take(Math.min(1,tint[3]*multiplier))
      ring.name='Target '+mode+' '+style
      const {x,y}=point(target)
      ring.position.set(x,.14,y)
      ring.rotation.x=-Math.PI/2
      // The source plane spans half a unit. Convert to battlefield scale.
      ring.scale.fromArray(scale).multiplyScalar(2)
      ring.material.color.fromArray(tint).convertSRGBToLinear().multiplyScalar(multiplier)
    }
  }
  return (marker,hidden,visible)=>{
    draw(marker,hidden,visible)
    if(marker?.engagement)draw(marker.engagement,hidden,visible)
    pools.normal.finish()
    pools.precise.finish()
  }
}
